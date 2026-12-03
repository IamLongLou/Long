import { DEFAULT_ROUNDTABLE_ROLES } from '../../../shared/constants';
import type { AIProvider } from '../../../shared/types';
import type { GraphEdge, StepNode, WorkflowGraph } from './types';

const ROUND_COUNT = 5;
const SPEAKERS = ['first', 'second', 'third', 'fourth'] as const;

function nodeId(round: number, role: string): string {
  return `round${round}_${role}`;
}

function makeRoundtableNode(round: number, role: string, speakerCount: number = SPEAKERS.length): StepNode {
  return {
    kind: 'step',
    provider: { type: 'role', role },
    role: `R${round}`,
    label: {
      builder: 'label.roundtable.round',
      args: [{ kind: 'literal', value: round }],
    },
    status: {
      builder: 'status.roundtable.speaker',
      args: [{ kind: 'literal', value: round }],
    },
    prompt: {
      builder: 'roundtable.buildPrompt',
      args: [
        { kind: 'input', name: 'question' },
        { kind: 'literal', value: round },
        { kind: 'providerName', provider: { type: 'role', role } },
        { kind: 'history', name: 'roundtable' },
        { kind: 'literal', value: speakerCount },
      ],
    },
    output: `${nodeId(round, role)}Response`,
    policy: 'serialRunStep',
    appendHistory: {
      history: 'roundtable',
      value: {
        round: { kind: 'literal', value: round },
        text: { kind: 'selfOutput' },
      },
    },
  };
}

function orderedRoundtableNodeIds(): string[] {
  const ids: string[] = [];
  for (let round = 1; round <= ROUND_COUNT; round += 1) {
    SPEAKERS.forEach((speaker) => ids.push(nodeId(round, speaker)));
  }
  return ids;
}

function makeRoundtableNodes(): Record<string, StepNode> {
  const nodes: Record<string, StepNode> = {};
  for (let round = 1; round <= ROUND_COUNT; round += 1) {
    SPEAKERS.forEach((speaker) => {
      nodes[nodeId(round, speaker)] = makeRoundtableNode(round, speaker);
    });
  }
  return nodes;
}

function makeRoundtableEdges(ids: string[]): GraphEdge[] {
  return ids.slice(0, -1).map((from, index) => ({ from, to: ids[index + 1] }));
}

const roundtableOrder = orderedRoundtableNodeIds();

export function createRoundtableGraphForProviders(participants: readonly AIProvider[]): WorkflowGraph {
  if (participants.length === 0) return roundtableGraph;
  const speakerRoles = participants.length === SPEAKERS.length
    ? [...SPEAKERS]
    : participants.map((_, index) => `speaker${index + 1}`);
  const ids = Array.from({ length: ROUND_COUNT }, (_, roundIndex) =>
    speakerRoles.map((role) => nodeId(roundIndex + 1, role)),
  ).flat();
  const nodes = Object.fromEntries(
    ids.map((id, index) => {
      const round = Math.floor(index / speakerRoles.length) + 1;
      const role = speakerRoles[index % speakerRoles.length];
      return [id, makeRoundtableNode(round, role, speakerRoles.length)];
    }),
  );

  return {
    schemaVersion: 1,
    id: 'roundtable',
    version: speakerRoles.length === SPEAKERS.length ? 5 : 6,
    mode: 'roundtable',
    start: ids[0],
    roles: Object.fromEntries(
      speakerRoles.map((role, index) => [role, { defaultProvider: participants[index], uiLabel: `Seat ${index + 1}` }]),
    ),
    preflight: { kind: 'serial', requiredRoles: speakerRoles },
    nodes,
    edges: makeRoundtableEdges(ids),
    onComplete: { status: '' },
  };
}

export const roundtableGraph: WorkflowGraph = {
  schemaVersion: 1,
  id: 'roundtable',
  version: 5,
  mode: 'roundtable',
  start: roundtableOrder[0],
  roles: {
    first: { defaultProvider: DEFAULT_ROUNDTABLE_ROLES.first, uiLabel: 'First' },
    second: { defaultProvider: DEFAULT_ROUNDTABLE_ROLES.second, uiLabel: 'Second' },
    third: { defaultProvider: DEFAULT_ROUNDTABLE_ROLES.third, uiLabel: 'Third' },
    fourth: { defaultProvider: DEFAULT_ROUNDTABLE_ROLES.fourth, uiLabel: 'Fourth' },
  },
  preflight: {
    kind: 'serial',
    // Custom assignments may share a provider; the built-in default uses all four.
    requiredRoles: ['first', 'second', 'third', 'fourth'],
  },
  nodes: makeRoundtableNodes(),
  edges: makeRoundtableEdges(roundtableOrder),
  onComplete: { status: '' },
};
