/**
 * Copyright (c) 2026 Custom Agile LLC. All rights reserved.
 */

import React, { useState, useEffect, useCallback } from 'react';
import '@customagile/widget-ai/styles/rally-app-tokens.css';

import type { RallyContext } from '@customagile/widget-ai/types/rally-context';
import { AppHeader } from '@customagile/widget-ai/components/AppHeader';
import { EditModePanel, SettingRow } from '@customagile/widget-ai/components/EditModePanel';
import { useWidgetSettings, defineWidgetSettings } from '@customagile/widget-ai/components/settings';

import type {
  HierarchicalCardBoardDataProvider,
  HierarchicalCardBoardSettings,
  StoryCard,
  ParentItem,
} from './types';
import { SCHEDULE_STATE_COLUMNS } from './types';
import { ParentGroup } from './components/ParentGroup';

// ── Constants ──────────────────────────────────────────────────────────

const PARENT_TYPE_OPTIONS = [
  { value: 'portfolioitem/feature', label: 'Feature' },
  { value: 'portfolioitem/epic', label: 'Epic' },
];

const SETTINGS_DEFAULTS = defineWidgetSettings<HierarchicalCardBoardSettings>({
  parentType: 'portfolioitem/feature',
  parentField: 'PortfolioItem',
  query: '',
  showUnparented: true,
});

// ── App component ──────────────────────────────────────────────────────

interface AppProps {
  rallyContext: RallyContext;
  data: HierarchicalCardBoardDataProvider;
}

export default function App({ rallyContext, data }: AppProps) {
  // ── Settings ───────────────────────────────────────────────────────
  const { settings, updateSetting, updateSettings } = useWidgetSettings<HierarchicalCardBoardSettings>(
    rallyContext,
    SETTINGS_DEFAULTS,
  );

  // ── Data state ─────────────────────────────────────────────────────
  const [stories, setStories] = useState<StoryCard[]>([]);
  const [parents, setParents] = useState<Map<number, ParentItem>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Data loading ───────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    if (rallyContext.isEditMode) return;
    setLoading(true);
    setError(null);
    try {
      const parentField = settings.parentField ?? 'PortfolioItem';
      const fetchedStories = await data.fetchStories(settings.query || null, parentField);
      setStories(fetchedStories);

      const parentOids = Array.from(
        new Set(
          fetchedStories
            .map((s) => s.PortfolioItemObjectID)
            .filter((id): id is number => id !== null),
        ),
      );

      if (parentOids.length > 0) {
        const fetchedParents = await data.fetchParents(
          settings.parentType ?? 'portfolioitem/feature',
          parentOids,
        );
        setParents(new Map(fetchedParents.map((p) => [p.ObjectID, p])));
      } else {
        setParents(new Map());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [data, rallyContext.isEditMode, settings.parentField, settings.parentType, settings.query]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // ── Card move handler ──────────────────────────────────────────────
  const handleCardMove = useCallback(
    async (storyOid: number, newState: string) => {
      setStories((prev) =>
        prev.map((s) => (s.ObjectID === storyOid ? { ...s, ScheduleState: newState } : s)),
      );
      try {
        await data.moveStory(storyOid, newState);
      } catch (err) {
        void loadData();
        throw err;
      }
    },
    [data, loadData],
  );

  const parentTypeLabel =
    PARENT_TYPE_OPTIONS.find((o) => o.value === (settings.parentType ?? 'portfolioitem/feature'))?.label ?? 'Feature';

  // ── EditMode ───────────────────────────────────────────────────────
  if (rallyContext.isEditMode) {
    return (
      <EditModePanel
        appName="Hierarchical Card Board"
        version="0.1.0"
        appSlug="hierarchical-card-board"
        settings={settings as unknown as Record<string, unknown>}
        onSave={(dirty: Partial<HierarchicalCardBoardSettings>) => {
          const nextParentType = dirty.parentType ?? settings.parentType;
          const nextParentField =
            nextParentType === 'portfolioitem/epic' ? 'PortfolioItem' : 'PortfolioItem';
          updateSettings({ ...dirty, parentField: nextParentField });
        }}
        onClose={() => { /* Rally controls EditMode exit */ }}
      >
        <SettingRow label="Parent Item Type" settingKey="parentType">
          <select
            value={settings.parentType ?? 'portfolioitem/feature'}
            onChange={(e) => {
              updateSetting('parentType', e.target.value);
              updateSetting('parentField', 'PortfolioItem');
            }}
            style={{
              padding: '4px 8px',
              fontSize: 'var(--ca-font-size-sm)',
              color: 'var(--ca-text-primary)',
              backgroundColor: 'var(--ca-surface-raised)',
              border: '1px solid var(--ca-border-default)',
              borderRadius: 'var(--ca-radius-xs)',
            }}
          >
            {PARENT_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </SettingRow>

        <SettingRow label="Additional Filter" settingKey="query">
          <input
            type="text"
            value={settings.query ?? ''}
            onChange={(e) => updateSetting('query', e.target.value)}
            placeholder='e.g. (Iteration.Name = "Sprint 42")'
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '4px 8px',
              fontSize: 'var(--ca-font-size-sm)',
              color: 'var(--ca-text-primary)',
              backgroundColor: 'var(--ca-surface-raised)',
              border: '1px solid var(--ca-border-default)',
              borderRadius: 'var(--ca-radius-xs)',
            }}
          />
        </SettingRow>

        <SettingRow label="Show unparented stories" settingKey="showUnparented">
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.showUnparented ?? true}
              onChange={(e) => updateSetting('showUnparented', e.target.checked)}
            />
            <span style={{ fontSize: 'var(--ca-font-size-sm)', color: 'var(--ca-text-secondary)' }}>
              Show stories with no {parentTypeLabel}
            </span>
          </label>
        </SettingRow>
      </EditModePanel>
    );
  }

  // ── Board view ─────────────────────────────────────────────────────

  // Group stories by parent OID
  const grouped = new Map<number | null, StoryCard[]>();
  for (const story of stories) {
    const key = story.PortfolioItemObjectID;
    const bucket = grouped.get(key);
    if (bucket) bucket.push(story);
    else grouped.set(key, [story]);
  }

  // Build ordered parent list: named parents sorted by name, then null (unparented)
  const namedParents: Array<{ parentOid: number; parent: ParentItem }> = [];
  for (const [oid] of grouped) {
    if (oid === null) continue;
    const parent = parents.get(oid) ?? {
      ObjectID: oid,
      FormattedID: '',
      Name: `${parentTypeLabel} #${oid}`,
      _type: 'portfolioitem/feature',
      State: null,
      PercentDoneByStoryCount: null,
    };
    namedParents.push({ parentOid: oid, parent });
  }
  namedParents.sort((a, b) => a.parent.Name.localeCompare(b.parent.Name));

  const showUnparented = settings.showUnparented ?? true;
  const parentEntries: Array<{ parentOid: number | null; parent: ParentItem | null }> = [
    ...namedParents,
    ...(showUnparented && grouped.has(null) ? [{ parentOid: null, parent: null }] : []),
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        fontFamily: 'var(--ca-font-family)',
        backgroundColor: 'var(--ca-surface-page)',
        color: 'var(--ca-text-primary)',
        overflow: 'hidden',
      }}
    >
      <AppHeader
        title="Hierarchical Card Board"
        help={{
          content: (
            <>
              <p>
                Stories are grouped by their parent {parentTypeLabel} and organized into kanban
                columns by Schedule State (Defined, In-Progress, Completed, Accepted).
              </p>
              <p>
                Drag a card between columns to update its Schedule State. Cards marked blocked
                show a red ⊘ banner with the blocked reason.
              </p>
              <p>
                Use Edit Mode to switch the parent item type or add a custom WSAPI filter.
              </p>
            </>
          ),
        }}
      />

      {error && (
        <div
          role="alert"
          style={{
            margin: 'var(--ca-space-2)',
            padding: 'var(--ca-space-2)',
            backgroundColor: 'var(--ca-status-red-bg)',
            color: 'var(--ca-status-red)',
            borderRadius: 'var(--ca-radius-sm)',
            fontSize: 'var(--ca-font-size-sm)',
          }}
        >
          ⚠ Error loading board: {error}
        </div>
      )}

      {loading && (
        <div
          aria-live="polite"
          aria-busy="true"
          style={{
            padding: 'var(--ca-space-4)',
            textAlign: 'center',
            color: 'var(--ca-text-secondary)',
            fontSize: 'var(--ca-font-size-sm)',
          }}
        >
          Loading…
        </div>
      )}

      {!loading && stories.length === 0 && !error && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--ca-text-secondary)',
            fontSize: 'var(--ca-font-size-sm)',
          }}
        >
          No stories found. Try adjusting your filter settings.
        </div>
      )}

      {!loading && stories.length > 0 && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'row',
            overflow: 'hidden',
            borderTop: '1px solid var(--ca-border-default)',
          }}
        >
          {SCHEDULE_STATE_COLUMNS.map((col) => {
            const colCount = stories.filter((s) => s.ScheduleState === col).length;
            return (
              <div
                key={col}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  borderRight: '1px solid var(--ca-border-default)',
                  minWidth: 0,
                  overflow: 'hidden',
                }}
              >
                {/* Column header */}
                <div
                  style={{
                    padding: '8px 12px',
                    borderBottom: '2px solid var(--ca-border-default)',
                    backgroundColor: 'var(--ca-surface-raised)',
                    fontWeight: 600,
                    fontSize: 'var(--ca-font-size-sm)',
                    color: 'var(--ca-text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    userSelect: 'none',
                  }}
                >
                  <span>{col}</span>
                  <span
                    style={{
                      background: 'var(--ca-border-default)',
                      color: 'var(--ca-text-secondary)',
                      borderRadius: '10px',
                      padding: '1px 7px',
                      fontSize: 'var(--ca-font-size-xs)',
                      fontWeight: 500,
                      minWidth: '20px',
                      textAlign: 'center',
                    }}
                    aria-label={`${colCount} stories`}
                  >
                    {colCount}
                  </span>
                </div>

                {/* Parent groups */}
                <div
                  style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '8px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  {parentEntries.map(({ parentOid, parent }) => {
                    const columnStories = (grouped.get(parentOid) ?? []).filter(
                      (s) => s.ScheduleState === col,
                    );
                    return (
                      <ParentGroup
                        key={parentOid ?? '__unparented__'}
                        parent={parent}
                        parentTypeLabel={parentTypeLabel}
                        stories={columnStories}
                        column={col}
                        onCardMove={handleCardMove}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
