import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createDemoState } from '../../data/demoState';
import { buildNathinGuideQueue } from '../../services/guide/nathinGuide';
import { NATHIN_AUTO_RESET_MS, NathinBanner } from './NathinBanner';

describe('NathinBanner', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('schaltet mit Nächster weiter und resettet manuell über Dringendster auf Punkt 1', () => {
    const state = createDemoState();
    const queue = buildNathinGuideQueue(state);
    expect(queue.length).toBeGreaterThan(2);

    render(
      <NathinBanner
        state={state}
        activeTab="cockpit"
        onHide={vi.fn()}
        onSelectGuideAction={vi.fn()}
      />
    );

    expect(screen.getByText(`Punkt 1 von ${queue.length}`)).toBeTruthy();
    expect(screen.queryByText('Dringendster')).toBeNull();

    fireEvent.click(screen.getByTitle('Zum nächsten offenen Punkt springen'));

    expect(screen.getByText(`Punkt 2 von ${queue.length}`)).toBeTruthy();
    expect(screen.getByText(queue[1].message)).toBeTruthy();

    const resetBtn = screen.getByTitle('Zurück zum dringendsten Punkt (#1)');
    expect(resetBtn).toBeTruthy();
    fireEvent.click(resetBtn);

    expect(screen.getByText(`Punkt 1 von ${queue.length}`)).toBeTruthy();
    expect(screen.getByText(queue[0].message)).toBeTruthy();
  });

  it('resettet nach Inaktivität automatisch auf den dringendsten Punkt (#1)', () => {
    vi.useFakeTimers();
    const state = createDemoState();
    const queue = buildNathinGuideQueue(state);

    render(
      <NathinBanner
        state={state}
        activeTab="cockpit"
        onHide={vi.fn()}
        onSelectGuideAction={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTitle('Zum nächsten offenen Punkt springen'));
    expect(screen.getByText(`Punkt 2 von ${queue.length}`)).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(NATHIN_AUTO_RESET_MS);
    });

    expect(screen.getByText(`Punkt 1 von ${queue.length}`)).toBeTruthy();
  });

  it('pausiert den Auto-Reset solange das Übersichtsmenü offen ist und läuft danach weiter', () => {
    vi.useFakeTimers();
    const state = createDemoState();
    const queue = buildNathinGuideQueue(state);

    render(
      <NathinBanner
        state={state}
        activeTab="cockpit"
        onHide={vi.fn()}
        onSelectGuideAction={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTitle('Zum nächsten offenen Punkt springen'));
    expect(screen.getByText(`Punkt 2 von ${queue.length}`)).toBeTruthy();

    fireEvent.click(
      screen.getByLabelText('Nathin-Menü mit allen offenen Punkten öffnen')
    );
    expect(screen.getByRole('menu')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(NATHIN_AUTO_RESET_MS * 2);
    });

    // Solange Menü offen ist, bleibt Punkt 2 erhalten
    expect(screen.getByText(`Punkt 2 von ${queue.length}`)).toBeTruthy();

    // Menü mit Escape schliessen -> Timer läuft neu an
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(NATHIN_AUTO_RESET_MS);
    });

    expect(screen.getByText(`Punkt 1 von ${queue.length}`)).toBeTruthy();
  });

  it('resettet automatisch auf Punkt 1 bei Tab-Wechsel oder veränderter Queue', () => {
    const state = createDemoState();
    const queue = buildNathinGuideQueue(state);

    const { rerender } = render(
      <NathinBanner
        state={state}
        activeTab="cockpit"
        onHide={vi.fn()}
        onSelectGuideAction={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTitle('Zum nächsten offenen Punkt springen'));
    expect(screen.getByText(`Punkt 2 von ${queue.length}`)).toBeTruthy();

    // Tab-Wechsel resettet auf Punkt 1
    rerender(
      <NathinBanner
        state={state}
        activeTab="pendenzen"
        onHide={vi.fn()}
        onSelectGuideAction={vi.fn()}
      />
    );
    expect(screen.getByText(`Punkt 1 von ${queue.length}`)).toBeTruthy();

    // Nochmals weiterschalten und dann obersten Punkt abhaken -> Queue-Änderung resettet auf #1
    fireEvent.click(screen.getByTitle('Zum nächsten offenen Punkt springen'));
    expect(screen.getByText(`Punkt 2 von ${queue.length}`)).toBeTruthy();

    const updatedState = {
      ...state,
      pendingTasks: state.pendingTasks.map((t, i) =>
        i === 0 ? { ...t, status: 'done' as const } : t
      ),
    };
    const nextQueue = buildNathinGuideQueue(updatedState);

    rerender(
      <NathinBanner
        state={updatedState}
        activeTab="pendenzen"
        onHide={vi.fn()}
        onSelectGuideAction={vi.fn()}
      />
    );

    expect(screen.getByText(`Punkt 1 von ${nextQueue.length}`)).toBeTruthy();
    expect(screen.getByText(nextQueue[0].message)).toBeTruthy();
  });

  it('öffnet bei Klick auf Nathin das Menü mit allen offenen Punkten und springt beim Klick direkt dorthin', () => {
    const state = createDemoState();
    const queue = buildNathinGuideQueue(state);
    const onSelectGuideAction = vi.fn();

    render(
      <NathinBanner
        state={state}
        activeTab="cockpit"
        onHide={vi.fn()}
        onSelectGuideAction={onSelectGuideAction}
      />
    );

    fireEvent.click(
      screen.getByLabelText('Nathin-Menü mit allen offenen Punkten öffnen')
    );

    const menu = screen.getByRole('menu', { name: 'Alle offenen Nathin-Punkte' });
    expect(menu).toBeTruthy();

    const items = screen.getAllByRole('menuitem');
    expect(items.length).toBe(queue.length);

    // Dritten Punkt direkt über das Menü auswählen
    fireEvent.click(items[2]);

    expect(onSelectGuideAction).toHaveBeenCalledTimes(1);
    expect(onSelectGuideAction).toHaveBeenCalledWith(queue[2]);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
