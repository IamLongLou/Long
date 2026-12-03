import { BRAINSTORM_ROUND_COUNT, BRAINSTORM_SPEAKERS_PER_ROUND, DEFAULT_ROUNDTABLE_ROLES } from '../../../shared/constants';
import type { AIProvider } from '../../../shared/types';
import type { GraphEdge, StepNode, WorkflowGraph } from './types';

const SPEAKERS = ['first', 'second', 'third', 'fourth'] as const;

function nodeId(round: number, role: string): string {
  return `round${round}_${role}`;
}

function speakersForRound(round: number, speakerRoles: readonly string[]): string[] {
  const offset = (round - 1) % speakerRoles.length;
  return Array.from({ length: speakerRoles.length }, (_, index) => speakerRoles[(offset + index) % speakerRoles.length]);
}

function makeBrainstormNode(round: number, role: string, speakerPosition: number, speakerCount = BRAINSTORM_SPEAKERS_PER_ROUND): StepNode {
  return {
    kind: 'step',
    provider: { type: 'role', role },
    role: `B${round}`,
    label: {
      builder: 'label.brainstorm.round',
      args: [{ kind: 'literal', value: round }],
    },
    status: {
      builder: 'status.brainstorm.round',
      args: [
        { kind: 'literal', value: round },
        { kind: 'literal', value: speakerPosition },
        { kind: 'literal', value: speakerCount },
      ],
    },
    prompt: {
      builder: 'brainstorm.buildPrompt',
      args: [
        { kind: 'input', name: 'question' },
        { kind: 'literal', value: round },
        { kind: 'literal', value: speakerPosition },
        { kind: 'history', name: 'brainstorm' },
        { kind: 'literal', value: speakerCount },
      ],
    },
    output: `${nodeId(round, role)}Response`,
    policy: 'serialRunStep',
    appendHistory: {
      history: 'brainstorm',
      value: {
        round: { kind: 'literal', value: round },
        text: { kind: 'selfOutput' },
      },
    },
  };
}

function orderedBrainstormSeats(speakerRoles: readonly string[] = SPEAKERS): { round: number; role: string; speakerPosition: number }[] {
  const seats: { round: number; role: string; speakerPosition: number }[] = [];
  for (let round = 1; round <= BRAINSTORM_ROUND_COUNT; round += 1) {
    speakersForRound(round, speakerRoles).forEach((role, index) => {
      seats.push({ round, role, speakerPosition: index + 1 });
    });
  }
  return seats;
}

function makeBrainstormNodes(
  order: readonly { round: number; role: string; speakerPosition: number }[] = brainstormOrder,
  speakerCount = BRAINSTORM_SPEAKERS_PER_ROUND,
): Record<string, StepNode> {
  return Object.fromEntries(
    order.map(({ round, role, speakerPosition }) => [
      nodeId(round, role),
      makeBrainstormNode(round, role, speakerPosition, speakerCount),
    ]),
  );
}

function makeBrainstormEdges(): GraphEdge[] {
  const ids = brainstormOrder.map(({ round, role }) => nodeId(round, role));
  return ids.slice(0, -1).map((from, index) => ({ from, to: ids[index + 1] }));
}

const brainstormOrder = orderedBrainstormSeats();

export function createBrainstormGraphForProviders(participants: readonly AIProvider[]): WorkflowGraph {
  if (participants.length === 0) return brainstormGraph;
  const speakerRoles = participants.length === SPEAKERS.length
    ? [...SPEAKERS]
    : participants.map((_, index) => `speaker${index + 1}`);
  const order = orderedBrainstormSeats(speakerRoles);
  const ids = order.map(({ round, role }) => nodeId(round, role));

  return {
    schemaVersion: 1,
    id: 'brainstorm',
    version: speakerRoles.length === SPEAKERS.length ? 4 : 5,
    mode: 'free',
    start: ids[0],
    roles: Object.fromEntries(
      speakerRoles.map((role, index) => [role, { defaultProvider: participants[index], uiLabel: `Seat ${index + 1}` }]),
    ),
    preflight: { kind: 'serial', requiredRoles: speakerRoles },
    nodes: makeBrainstormNodes(order, speakerRoles.length),
    edges: ids.slice(0, -1).map((from, index) => ({ from, to: ids[index + 1] })),
    onComplete: { status: '' },
  };
}

export const brainstormGraph: WorkflowGraph = {
  schemaVersion: 1,
  id: 'brainstorm',
  version: 4,
  mode: 'free',
  start: nodeId(brainstormOrder[0].round, brainstormOrder[0].role),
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
  nodes: makeBrainstormNodes(),
  edges: makeBrainstormEdges(),
  onComplete: { status: '' },
};
