/**
 * Copyright (c) 2026 Custom Agile LLC. All rights reserved.
 */

import React, { useState } from 'react';
import type { ParentItem, StoryCard } from '../types';
import { StoryCardView } from './StoryCardView';

interface ParentGroupProps {
  parent: ParentItem | null;
  parentTypeLabel: string;
  stories: StoryCard[];
  column: string;
  onCardMove: (storyOid: number, newState: string) => Promise<void>;
}

export function ParentGroup({
  parent,
  parentTypeLabel,
  stories,
  column,
  onCardMove,
}: ParentGroupProps) {
  const [collapsed, setCollapsed] = useState(false);

  if (stories.length === 0 && parent === null) return null;

  const label = parent
    ? `${parent.FormattedID ? parent.FormattedID + ': ' : ''}${parent.Name}`
    : `(No ${parentTypeLabel})`;

  const percent = parent?.PercentDoneByStoryCount ?? null;
  const displayPct = percent !== null ? Math.round(Math.max(0, Math.min(1, percent)) * 100) : null;

  return (
    <div
      style={{
        border: '1px solid var(--ca-border-default)',
        borderRadius: 'var(--ca-radius-sm)',
        overflow: 'hidden',
        backgroundColor: 'var(--ca-surface-raised)',
      }}
    >
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        style={{
          display: 'flex',
          width: '100%',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 8px',
          background: 'var(--ca-surface-raised)',
          border: 'none',
          borderBottom: collapsed ? 'none' : '1px solid var(--ca-border-subtle)',
          cursor: 'pointer',
          textAlign: 'left',
          fontSize: 'var(--ca-font-size-xs)',
          color: 'var(--ca-text-primary)',
          fontWeight: 600,
          minWidth: 0,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            display: 'inline-block',
            transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
            transition: 'transform 0.15s',
            fontSize: '10px',
            color: 'var(--ca-text-secondary)',
            flexShrink: 0,
          }}
        >
          ▾
        </span>

        <span
          style={{
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            minWidth: 0,
          }}
          title={label}
        >
          {label}
        </span>

        {parent?.State && (
          <span
            style={{
              fontSize: 'var(--ca-font-size-xs)',
              color: 'var(--ca-text-secondary)',
              flexShrink: 0,
              padding: '1px 5px',
              border: '1px solid var(--ca-border-subtle)',
              borderRadius: '10px',
              background: 'var(--ca-surface-page)',
            }}
          >
            {parent.State}
          </span>
        )}

        <span
          style={{ flexShrink: 0, fontSize: 'var(--ca-font-size-xs)', color: 'var(--ca-text-secondary)' }}
          aria-label={`${stories.length} stories`}
        >
          {stories.length}
        </span>
      </button>

      {!collapsed && displayPct !== null && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 8px 2px' }}>
          <div
            role="progressbar"
            aria-valuenow={displayPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${displayPct}% done`}
            title={`${displayPct}% done by story count`}
            style={{ height: '4px', background: 'var(--ca-border-default)', borderRadius: '2px', overflow: 'hidden', flex: 1 }}
          >
            <div
              style={{
                height: '100%',
                width: `${displayPct}%`,
                background: displayPct === 100 ? 'var(--ca-status-green)' : 'var(--ca-status-blue)',
                borderRadius: '2px',
                transition: 'width 0.2s ease',
              }}
            />
          </div>
          <span
            style={{
              fontSize: 'var(--ca-font-size-xs)',
              color: 'var(--ca-text-secondary)',
              flexShrink: 0,
              minWidth: '28px',
              textAlign: 'right',
            }}
          >
            {displayPct}%
          </span>
        </div>
      )}

      {!collapsed && (
        <div style={{ padding: '6px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {stories.length === 0 ? (
            <div
              style={{
                padding: '8px',
                color: 'var(--ca-text-disabled)',
                fontSize: 'var(--ca-font-size-xs)',
                textAlign: 'center',
                fontStyle: 'italic',
              }}
            >
              No stories in {column}
            </div>
          ) : (
            stories.map((story) => (
              <StoryCardView key={story.ObjectID} story={story} onCardMove={onCardMove} />
            ))
          )}
        </div>
      )}
    </div>
  );
}
