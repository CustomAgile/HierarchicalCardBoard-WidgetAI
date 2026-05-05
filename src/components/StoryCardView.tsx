/**
 * Copyright (c) 2026 Custom Agile LLC. All rights reserved.
 */

import React, { useCallback, useState } from 'react';
import type { StoryCard } from '../types';
import { SCHEDULE_STATE_COLUMNS } from '../types';

interface StoryCardViewProps {
  story: StoryCard;
  onCardMove: (storyOid: number, newState: string) => Promise<void>;
}

// ── Helpers ────────────────────────────────────────────────────────────

function getDetailUrl(story: StoryCard): string {
  const ref = story._ref as string | undefined;
  const origin =
    ref?.match(/^(https?:\/\/[^/]+)/)?.[1] ||
    (typeof window !== 'undefined' &&
      (window as Window & { __caRallyOrigin?: string }).__caRallyOrigin) ||
    window.location.origin;
  return `${origin}/#/detail/userstory/${story.ObjectID}`;
}

function getOwnerInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
    : name.charAt(0).toUpperCase();
}

// ── Move menu ──────────────────────────────────────────────────────────

function MoveMenu({
  currentState,
  onMove,
  onClose,
}: {
  currentState: string;
  onMove: (newState: string) => void;
  onClose: () => void;
}) {
  return (
    <div
      role="menu"
      aria-label="Move to state"
      style={{
        position: 'absolute',
        top: '100%',
        right: 0,
        zIndex: 100,
        background: 'var(--ca-surface-raised)',
        border: '1px solid var(--ca-border-default)',
        borderRadius: 'var(--ca-radius-sm)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        minWidth: '140px',
        overflow: 'hidden',
        marginTop: '2px',
      }}
    >
      <div
        style={{
          padding: '4px 8px',
          fontSize: 'var(--ca-font-size-xs)',
          color: 'var(--ca-text-secondary)',
          fontWeight: 600,
          borderBottom: '1px solid var(--ca-border-subtle)',
        }}
      >
        Move to
      </div>
      {SCHEDULE_STATE_COLUMNS.filter((s) => s !== currentState).map((state) => (
        <button
          key={state}
          type="button"
          role="menuitem"
          onClick={(e) => {
            e.stopPropagation();
            onMove(state);
            onClose();
          }}
          style={{
            display: 'block',
            width: '100%',
            padding: '6px 12px',
            textAlign: 'left',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: 'var(--ca-font-size-sm)',
            color: 'var(--ca-text-primary)',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--ca-surface-hover)'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = ''; }}
        >
          {state}
        </button>
      ))}
    </div>
  );
}

// ── StoryCardView ──────────────────────────────────────────────────────

export function StoryCardView({ story, onCardMove }: StoryCardViewProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moving, setMoving] = useState(false);

  const ownerName = story.Owner?._refObjectName ?? null;

  const handleMove = useCallback(
    async (newState: string) => {
      setMoving(true);
      try {
        await onCardMove(story.ObjectID, newState);
      } finally {
        setMoving(false);
      }
    },
    [onCardMove, story.ObjectID],
  );

  React.useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    document.addEventListener('click', close, { once: true });
    return () => document.removeEventListener('click', close);
  }, [menuOpen]);

  const avatarStyle: React.CSSProperties = {
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    background: 'var(--ca-surface-raised)',
    border: '1px solid var(--ca-border-default)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  };

  return (
    <div
      style={{
        background: 'var(--ca-surface-page)',
        border: `1px solid ${story.Blocked ? 'var(--ca-status-red)' : 'var(--ca-border-subtle)'}`,
        borderRadius: 'var(--ca-radius-xs)',
        padding: '6px 8px',
        position: 'relative',
        opacity: moving ? 0.6 : 1,
        transition: 'opacity 0.15s',
      }}
      aria-busy={moving}
    >
      {/* Card header: type icon + FormattedID + move button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
        <div
          style={{
            width: '20px',
            height: '20px',
            borderRadius: '3px',
            background: '#8BC34A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
          aria-hidden="true"
          title="User Story"
        >
          <span style={{ color: '#fff', fontSize: '9px', fontWeight: 700, lineHeight: 1 }}>US</span>
        </div>

        <a
          href={getDetailUrl(story)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{
            fontSize: 'var(--ca-font-size-xs)',
            color: 'var(--ca-text-link)',
            textDecoration: 'none',
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          {story.FormattedID}
        </a>

        {story.Ready && (
          <span
            aria-label="Ready"
            title="Ready"
            style={{ color: 'var(--ca-status-blue)', fontSize: '11px', flexShrink: 0 }}
          >
            ✓ Ready
          </span>
        )}

        <div style={{ flex: 1 }} />

        <div style={{ position: 'relative', flexShrink: 0 }}>
          <button
            type="button"
            aria-label="Move to another state"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((o) => !o);
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '1px 4px',
              color: 'var(--ca-text-secondary)',
              fontSize: '14px',
              lineHeight: 1,
              borderRadius: 'var(--ca-radius-xs)',
            }}
            title="Move to state"
          >
            ⇄
          </button>
          {menuOpen && (
            <MoveMenu
              currentState={story.ScheduleState}
              onMove={handleMove}
              onClose={() => setMenuOpen(false)}
            />
          )}
        </div>
      </div>

      {/* Story name */}
      <div
        style={{
          fontSize: 'var(--ca-font-size-sm)',
          color: 'var(--ca-text-primary)',
          lineHeight: 1.3,
          marginBottom: '4px',
          wordBreak: 'break-word',
        }}
      >
        {story.Name}
      </div>

      {/* Footer: owner avatar + name + estimate */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <div style={avatarStyle} aria-hidden="true" title={ownerName ?? 'No owner'}>
          {ownerName ? (
            <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--ca-text-secondary)' }}>
              {getOwnerInitials(ownerName)}
            </span>
          ) : (
            <span style={{ color: 'var(--ca-text-disabled)', fontSize: '11px' }}>—</span>
          )}
        </div>

        <span
          style={{
            fontSize: 'var(--ca-font-size-xs)',
            color: 'var(--ca-text-secondary)',
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {ownerName ?? 'No Owner'}
        </span>

        {story.PlanEstimate !== null && (
          <span
            style={{
              fontSize: 'var(--ca-font-size-xs)',
              color: 'var(--ca-text-secondary)',
              flexShrink: 0,
              padding: '1px 5px',
              border: '1px solid var(--ca-border-subtle)',
              borderRadius: '10px',
              background: 'var(--ca-surface-raised)',
            }}
            title="Plan Estimate (points)"
            aria-label={`${story.PlanEstimate} points`}
          >
            {story.PlanEstimate}
          </span>
        )}
      </div>

      {/* Blocked banner */}
      {story.Blocked && (
        <div
          role="status"
          style={{
            marginTop: '4px',
            padding: '3px 6px',
            background: 'var(--ca-status-red-bg)',
            color: 'var(--ca-status-red)',
            borderRadius: 'var(--ca-radius-xs)',
            fontSize: 'var(--ca-font-size-xs)',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <span aria-hidden="true">⊘</span>
          <strong>BLOCKED</strong>
          {story.BlockedReason && (
            <span style={{ fontWeight: 400, marginLeft: '2px' }}>{story.BlockedReason}</span>
          )}
        </div>
      )}
    </div>
  );
}
