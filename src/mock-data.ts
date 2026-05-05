/**
 * Copyright (c) 2026 Custom Agile LLC. All rights reserved.
 */

import { DEFAULT_RALLY_CONTEXT } from '@customagile/widget-ai/types/rally-context';
import type { RallyContext } from '@customagile/widget-ai/types/rally-context';
import type {
  HierarchicalCardBoardDataProvider,
  StoryCard,
  ParentItem,
} from './types';

// ── Mock parent features ───────────────────────────────────────────────

const MOCK_PARENTS: ParentItem[] = [
  {
    ObjectID: 5001,
    FormattedID: 'F5001',
    Name: 'SSO / Single Sign-On',
    _type: 'portfolioitem/feature',
    State: 'In-Progress',
    PercentDoneByStoryCount: 0.4,
    _ref: '/portfolioitem/feature/5001',
  },
  {
    ObjectID: 5002,
    FormattedID: 'F5002',
    Name: 'Customer-Facing API v2',
    _type: 'portfolioitem/feature',
    State: 'Defined',
    PercentDoneByStoryCount: 0.1,
    _ref: '/portfolioitem/feature/5002',
  },
  {
    ObjectID: 5003,
    FormattedID: 'F5003',
    Name: 'Mobile Offline Mode',
    _type: 'portfolioitem/feature',
    State: 'Defined',
    PercentDoneByStoryCount: 0,
    _ref: '/portfolioitem/feature/5003',
  },
  {
    ObjectID: 5004,
    FormattedID: 'F5004',
    Name: 'GDPR Data Retention Compliance',
    _type: 'portfolioitem/feature',
    State: 'Completed',
    PercentDoneByStoryCount: 1.0,
    _ref: '/portfolioitem/feature/5004',
  },
];

// ── Mock user stories ──────────────────────────────────────────────────

function makeStory(
  oid: number,
  fid: string,
  name: string,
  scheduleState: string,
  parentOid: number | null,
  estimate: number | null,
  ownerName: string | null,
  blocked = false,
  ready = false,
  blockedReason: string | null = null,
  inProgressDate: string | null = null,
): StoryCard {
  return {
    ObjectID: oid,
    FormattedID: fid,
    Name: name,
    ScheduleState: scheduleState,
    PortfolioItemObjectID: parentOid,
    PlanEstimate: estimate,
    Blocked: blocked,
    BlockedReason: blockedReason,
    Ready: ready,
    Owner: ownerName
      ? { _ref: `/user/${oid}`, _refObjectName: ownerName, ObjectID: oid }
      : null,
    InProgressDate: inProgressDate,
    _ref: `/hierarchicalrequirement/${oid}`,
  };
}

export const MOCK_STORIES: StoryCard[] = [
  // F5001 — SSO / Single Sign-On
  makeStory(1001, 'US1001', 'Implement SAML 2.0 provider integration',    'In-Progress', 5001, 5,    'Alice Smith',  false, false, null, '2026-04-15T09:00:00Z'),
  makeStory(1002, 'US1002', 'Add SSO login button to login page',         'Completed',   5001, 2,    'Alice Smith'),
  makeStory(1003, 'US1003', 'Write SSO setup documentation',              'Defined',     5001, 3,    'Bob Jones',    false, true),
  makeStory(1004, 'US1004', 'Configure IdP metadata endpoint',            'In-Progress', 5001, 3,    'Alice Smith',  true,  false, 'Waiting on IdP certificate from vendor', '2026-04-20T14:00:00Z'),
  makeStory(1005, 'US1005', 'Add SSO bypass toggle for testing',          'Accepted',    5001, 1,    'Carol Lee'),

  // F5002 — Customer-Facing API v2
  makeStory(1006, 'US1006', 'Design REST resource model for v2',          'Accepted',    5002, 5,    'Bob Jones'),
  makeStory(1007, 'US1007', 'Implement pagination for GET /items',        'In-Progress', 5002, 3,    'Carol Lee',    false, false, null, '2026-04-22T10:00:00Z'),
  makeStory(1008, 'US1008', 'Add OpenAPI spec generation',                'Defined',     5002, 5,    'Bob Jones'),
  makeStory(1009, 'US1009', 'Write API migration guide for customers',    'Defined',     5002, 3,    null,           false, true),
  makeStory(1010, 'US1010', 'Rate limiting middleware',                   'Defined',     5002, 5,    'Bob Jones'),
  makeStory(1011, 'US1011', 'Versioned endpoint routing',                 'Completed',   5002, 3,    'Carol Lee'),

  // F5003 — Mobile Offline Mode
  makeStory(1012, 'US1012', 'Design offline-first data sync strategy',    'Defined',     5003, 8,    'Alice Smith'),
  makeStory(1013, 'US1013', 'Implement local SQLite cache layer',         'Defined',     5003, 13,   null,           true,  false, 'Architecture decision pending'),
  makeStory(1014, 'US1014', 'Offline conflict resolution UX',             'Defined',     5003, 5,    'Bob Jones'),

  // F5004 — GDPR Data Retention
  makeStory(1015, 'US1015', 'Audit all PII storage fields',               'Accepted',    5004, 5,    'Carol Lee'),
  makeStory(1016, 'US1016', 'Implement automated retention purge job',    'Accepted',    5004, 8,    'Alice Smith'),
  makeStory(1017, 'US1017', 'Add data export endpoint for users',         'Accepted',    5004, 5,    'Carol Lee'),
  makeStory(1018, 'US1018', 'Legal review sign-off',                      'Accepted',    5004, 2,    'Bob Jones'),

  // Unparented stories
  makeStory(1019, 'US1019', 'Fix date picker timezone bug',               'In-Progress', null, 1,    'Carol Lee',    false, false, null, '2026-04-23T08:00:00Z'),
  makeStory(1020, 'US1020', 'Update Node.js to 22 LTS',                   'Defined',     null, 2,    null),
];

// ── Provider ───────────────────────────────────────────────────────────

const STORY_STORE = new Map<number, StoryCard>(
  MOCK_STORIES.map((s) => [s.ObjectID, { ...s }]),
);

export const mockProvider: HierarchicalCardBoardDataProvider = {
  fetchStories: async () => [...STORY_STORE.values()],

  fetchParents: async (_parentType, objectIds) => {
    const ids = new Set(objectIds);
    return MOCK_PARENTS.filter((p) => ids.has(p.ObjectID));
  },

  moveStory: async (storyOid, newState) => {
    const story = STORY_STORE.get(storyOid);
    if (story) {
      STORY_STORE.set(storyOid, { ...story, ScheduleState: newState });
    }
  },
};

// ── Mock context ───────────────────────────────────────────────────────

export const mockContext: RallyContext = {
  ...DEFAULT_RALLY_CONTEXT,
  User: {
    _ref: '/user/999',
    DisplayName: 'Mock User',
    EmailAddress: 'mock@example.com',
    UserName: 'mockuser',
    ObjectID: 999,
  },
  WidgetName: 'Hierarchical Card Board',
  WidgetUUID: 'mock-hcb-uuid',
  isEditMode: false,
  Settings: {},
};
