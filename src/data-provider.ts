/**
 * Copyright (c) 2026 Custom Agile LLC. All rights reserved.
 */

import type { RallyContext } from '@customagile/widget-ai/types/rally-context';
import { wsapiQueryAll, wsapiUpdate } from '@customagile/widget-ai/data/wsapi';
import type { ArtifactTypeKey } from '@customagile/widget-ai/types/rally-registry';
import type {
  HierarchicalCardBoardDataProvider,
  StoryCard,
  ParentItem,
} from './types';

// ── Field lists ────────────────────────────────────────────────────────

const STORY_FETCH =
  'ObjectID,FormattedID,Name,ScheduleState,PortfolioItem,Parent,PlanEstimate,Blocked,BlockedReason,Ready,Owner,InProgressDate';

const PARENT_FETCH =
  'ObjectID,FormattedID,Name,_type,State,PercentDoneByStoryCount';

// ── Mappers ────────────────────────────────────────────────────────────

function mapStories(
  results: Record<string, unknown>[],
  parentField: string,
): StoryCard[] {
  return results.map((r) => {
    const owner = r.Owner as { _ref: string; _refObjectName: string; ObjectID?: number } | null | undefined;
    const portfolioItem = r.PortfolioItem as { ObjectID?: number } | null | undefined;
    const parentRef = r.Parent as { ObjectID?: number } | null | undefined;
    const parentOid =
      parentField === 'PortfolioItem'
        ? (portfolioItem?.ObjectID ?? null)
        : (parentRef?.ObjectID ?? null);

    return {
      ObjectID: r.ObjectID as number,
      FormattedID: r.FormattedID as string,
      Name: (r.Name as string) ?? '',
      ScheduleState: (r.ScheduleState as string) ?? 'Defined',
      PortfolioItemObjectID: parentOid,
      PlanEstimate: (r.PlanEstimate as number | null) ?? null,
      Blocked: !!(r.Blocked as boolean | null),
      BlockedReason: (r.BlockedReason as string | null) ?? null,
      Ready: !!(r.Ready as boolean | null),
      Owner: owner ?? null,
      InProgressDate: (r.InProgressDate as string | null) ?? null,
      _ref: r._ref as string | undefined,
    };
  });
}

function mapParents(results: Record<string, unknown>[]): ParentItem[] {
  return results.map((r) => {
    const state = r.State as { _refObjectName?: string } | string | null | undefined;
    return {
      ObjectID: r.ObjectID as number,
      FormattedID: r.FormattedID as string,
      Name: (r.Name as string) ?? '',
      _type: (r._type as string) ?? 'portfolioitem/feature',
      State: typeof state === 'string' ? state : (state?._refObjectName ?? null),
      PercentDoneByStoryCount: (r.PercentDoneByStoryCount as number | null) ?? null,
      _ref: r._ref as string | undefined,
    };
  });
}

// ── Provider factory ───────────────────────────────────────────────────

export function createRallyProvider(
  ctx: RallyContext,
): HierarchicalCardBoardDataProvider {
  const workspaceRef =
    typeof ctx.GlobalScope.Workspace === 'string'
      ? ctx.GlobalScope.Workspace
      : ctx.GlobalScope.Workspace._ref;

  const projectRef =
    typeof ctx.GlobalScope.Project === 'string'
      ? ctx.GlobalScope.Project
      : ctx.GlobalScope.Project._ref;

  const scopeParams = {
    workspace: workspaceRef || undefined,
    project: projectRef || undefined,
    projectScopeDown: ctx.GlobalScope.ProjectScopeDown,
  };

  return {
    async fetchStories(extraQuery, _parentField) {
      const results = await wsapiQueryAll('hierarchicalrequirement' as ArtifactTypeKey, {
        fetch: STORY_FETCH,
        query: extraQuery ?? '',
        ...scopeParams,
        pagesize: 2000,
      });
      return mapStories(results as Record<string, unknown>[], _parentField);
    },

    async fetchParents(parentType, objectIds) {
      if (objectIds.length === 0) return [];

      // Rally WSAPI max query length: batch in groups of 100
      const BATCH = 100;
      const allParents: ParentItem[] = [];

      for (let i = 0; i < objectIds.length; i += BATCH) {
        const batch = objectIds.slice(i, i + BATCH);
        const queryParts = batch.map((id) => `(ObjectID = ${id})`);
        const query =
          queryParts.length === 1
            ? queryParts[0]
            : queryParts.reduce((a, b) => `(${a} OR ${b})`);

        const results = await wsapiQueryAll(parentType as ArtifactTypeKey, {
          fetch: PARENT_FETCH,
          query,
          workspace: workspaceRef || undefined,
          pagesize: 200,
        });
        allParents.push(...mapParents(results as Record<string, unknown>[]));
      }

      return allParents;
    },

    async moveStory(storyOid, newState) {
      await wsapiUpdate('hierarchicalrequirement' as ArtifactTypeKey, storyOid, {
        ScheduleState: newState,
      } as never);
    },
  };
}
