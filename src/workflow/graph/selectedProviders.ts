import type { AIProvider, ModeRoles, WorkflowPresetId } from '../../../shared/types';
import { createBrainstormGraphForProviders } from './brainstormGraph';
import { createRoundtableGraphForProviders } from './roundtableGraph';
import { workflowGraphs } from './builtinGraphs';
import type { FanoutNode, RoleKey, WorkflowGraph } from './types';

const ADDITIONAL_RESPONSES = 'additionalSelectedResponses';

export interface SelectedProviderGraph {
  graph: WorkflowGraph;
  roles?: Partial<Record<RoleKey, AIProvider>>;
}

export function workflowGraphForProviderSelection(
  presetId: WorkflowPresetId,
  selectedProviders: readonly AIProvider[],
  suppliedRoles?: ModeRoles,
): SelectedProviderGraph {
  const participants = [...new Set(selectedProviders)];
  if (presetId === 'brainstorm') {
    const ordered = orderedParticipants(participants, suppliedRoles);
    if (ordered.length === 4) {
      const graph = workflowGraphs.brainstorm;
      const roles = assignRolesToSelectedProviders(graph, ordered, suppliedRoles);
      if (new Set(Object.values(roles)).size === ordered.length) return { graph, roles };
    }
    return { graph: createBrainstormGraphForProviders(ordered) };
  }
  if (presetId === 'roundtable') {
    const ordered = orderedParticipants(participants, suppliedRoles);
    if (ordered.length === 4) {
      const graph = workflowGraphs.roundtable;
      const roles = assignRolesToSelectedProviders(graph, ordered, suppliedRoles);
      if (new Set(Object.values(roles)).size === ordered.length) return { graph, roles };
    }
    return { graph: createRoundtableGraphForProviders(ordered) };
  }

  const baseGraph = workflowGraphs[presetId];
  if (participants.length === 0 || baseGraph.preflight.kind === 'free') return { graph: baseGraph };

  const roles = assignRolesToSelectedProviders(baseGraph, participants, suppliedRoles);
  const assignedProviders = new Set(Object.values(roles));
  const additionalProviders = participants.filter((provider) => !assignedProviders.has(provider));
  if (additionalProviders.length === 0) return { graph: baseGraph, roles };

  return {
    graph: addAdditionalParticipants(baseGraph, additionalProviders),
    roles,
  };
}

function orderedParticipants(providers: readonly AIProvider[], roles?: ModeRoles): AIProvider[] {
  const enabled = new Set(providers);
  const preferred = Object.values(roles ?? {}).filter((provider): provider is AIProvider => enabled.has(provider));
  return [...new Set([...preferred, ...providers])];
}

function assignRolesToSelectedProviders(
  graph: WorkflowGraph,
  providers: readonly AIProvider[],
  suppliedRoles?: ModeRoles,
): Partial<Record<RoleKey, AIProvider>> {
  const supplied = suppliedRoles as Partial<Record<RoleKey, AIProvider>> | undefined;
  const assigned: Partial<Record<RoleKey, AIProvider>> = {};
  const used = new Set<AIProvider>();

  Object.entries(graph.roles).forEach(([role, config], index) => {
    const requested = supplied?.[role] ?? config.defaultProvider;
    if (requested && providers.includes(requested)) {
      assigned[role] = requested;
      used.add(requested);
      return;
    }
    const replacement = providers.find((provider) => !used.has(provider)) ?? providers[index % providers.length];
    assigned[role] = replacement;
    used.add(replacement);
  });

  return assigned;
}

function addAdditionalParticipants(graph: WorkflowGraph, providers: readonly AIProvider[]): WorkflowGraph {
  const extraRoleNames = providers.map((_, index) => `additional${index + 1}`);
  const firstNodes = graph.mode === 'consult' ? ['first', 'second'] : [graph.start];
  const nodes = { ...graph.nodes };

  for (const nodeId of firstNodes) {
    const node = nodes[nodeId];
    if (node?.kind !== 'step') continue;
    nodes[nodeId] = {
      ...node,
      prompt: {
        builder: 'workflow.withAdditionalPerspectives',
        args: [
          { kind: 'literal', value: node.prompt.builder },
          ...node.prompt.args,
          { kind: 'aggregate', name: ADDITIONAL_RESPONSES },
        ],
      },
    };
  }

  const additionalNode: FanoutNode = {
    kind: 'fanout',
    over: { type: 'roles', roles: extraRoleNames },
    template: {
      provider: { type: 'loopVar', name: 'selectedProvider' },
      role: 'Additional participant',
      label: { builder: 'label.selectedProvider' },
      status: { builder: 'status.selectedProviders' },
      prompt: {
        builder: 'workflow.additionalPerspective',
        args: [
          { kind: 'literal', value: graph.mode ?? graph.id },
          { kind: 'providerName', provider: { type: 'loopVar', name: 'selectedProvider' } },
          { kind: 'input', name: 'question' },
        ],
      },
      output: ADDITIONAL_RESPONSES,
      policy: 'serialRunStep',
    },
    output: ADDITIONAL_RESPONSES,
    join: 'all',
    errorPolicy: 'fail',
  };
  const requiredRoles = graph.preflight.requiredRoles;
  const roles = Object.fromEntries(
    providers.map((provider, index) => [extraRoleNames[index], { defaultProvider: provider, uiLabel: `Participant ${index + 1}` }]),
  );

  return {
    ...graph,
    version: (graph.version ?? 1) + 1,
    start: 'additionalSelectedProviders',
    roles: { ...graph.roles, ...roles },
    preflight: {
      ...graph.preflight,
      requiredRoles: Array.isArray(requiredRoles) ? [...requiredRoles, ...extraRoleNames] : requiredRoles,
    },
    nodes: { ...nodes, additionalSelectedProviders: additionalNode },
    edges: [...graph.edges, { from: 'additionalSelectedProviders', to: graph.start }],
  };
}