/**
 * Copyright (c) 2026 Custom Agile LLC. All rights reserved.
 */

import type { WidgetSettings } from '@customagile/widget-ai/components/settings';

// ── Schedule state column ordering ────────────────────────────────────

export const SCHEDULE_STATE_COLUMNS = [
  'Defined',
  'In-Progress',
  'Completed',
  'Accepted',
] as const;

export type ScheduleStateValue = (typeof SCHEDULE_STATE_COLUMNS)[number];

// ── Card data shapes ───────────────────────────────────────────────────

/**
 * A user story (child) card displayed in a kanban column.
 * Matches fields fetched from the HierarchicalRequirement WSAPI endpoint.
 */
export interface StoryCard {
  ObjectID: number;
  FormattedID: string;
  Name: string;
  /** ScheduleState value — determines which column the card belongs to */
  ScheduleState: string;
  /** Parent feature/portfolio item ref */
  PortfolioItemObjectID: number | null;
  /** Plan estimate (story points) */
  PlanEstimate: number | null;
  Blocked: boolean;
  BlockedReason: string | null;
  Ready: boolean;
  Owner: { _ref: string; _refObjectName: string; ObjectID?: number } | null;
  /** ISO 8601 date — used for age indicator */
  InProgressDate: string | null;
  _ref?: string;
  [key: string]: unknown;
}

/**
 * A portfolio item (parent) used to group story cards.
 * Typically a Feature, loaded by ObjectID reference from stories.
 */
export interface ParentItem {
  ObjectID: number;
  FormattedID: string;
  Name: string;
  /** Portfolio item type name, e.g. "Feature" */
  _type: string;
  State: string | null;
  PercentDoneByStoryCount: number | null;
  _ref?: string;
}

// ── App settings ───────────────────────────────────────────────────────

export interface HierarchicalCardBoardSettings extends WidgetSettings {
  /**
   * WSAPI type path for the parent grouping level.
   * E.g. "portfolioitem/feature" or "portfolioitem/epic".
   */
  parentType: string;
  /**
   * Field on child cards that references the parent.
   * "PortfolioItem" for features, "Parent" for user stories as children of user stories.
   */
  parentField: string;
  /** Optional additional WSAPI filter for child cards */
  query: string;
  /** Show unparented stories in a separate group */
  showUnparented: boolean;
}

// ── DataProvider interface ─────────────────────────────────────────────

export interface HierarchicalCardBoardDataProvider {
  /**
   * Fetch user stories for the current project scope.
   * Returns all stories (provider handles paging).
   * @param extraQuery  Optional additional WSAPI query filter
   * @param parentField  Field name that references the parent item (PortfolioItem or Parent)
   */
  fetchStories(extraQuery: string | null, parentField: string): Promise<StoryCard[]>;

  /**
   * Fetch parent items (features/epics) by ObjectIDs gathered from stories.
   * @param parentType  WSAPI type path, e.g. "portfolioitem/feature"
   * @param objectIds   Set of parent ObjectIDs to load
   */
  fetchParents(parentType: string, objectIds: number[]): Promise<ParentItem[]>;

  /**
   * Move a story to a new ScheduleState column.
   * @param storyOid  ObjectID of the story
   * @param newState  Target ScheduleState value
   */
  moveStory(storyOid: number, newState: string): Promise<void>;
}
