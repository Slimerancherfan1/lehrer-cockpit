import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createDemoState } from '../../data/demoState';
import { buildNathinGuideQueue } from '../../services/guide/nathinGuide';
import { NathinGuideLauncher } from './NathinGuideLauncher';

describe('NathinGuideLauncher', () => {
  afterEach(() => {
    cleanup();
  });

  it('zeigt standardmässig nur den kompakten Button und öffnet beim Klick den Schritt-für-Schritt-Guide', () => {
    const state = createDemoState();
    const queue = buildNathinGuideQueue(state);
    expect(queue.length).toBeGreaterThan(2);

    render(
      <NathinGuideLauncher
        state={state}
        activeTab="cockpit"
        onSelectGuideAction={vi.fn()}
      />
    );

    const trigger = screen.getByLabelText('Nathin-Guide öffnen');
    expect(trigger).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(trigger);

    expect(
      screen.getByRole('dialog', { name: 'Nathin-Guide Schritt für Schritt' })
    ).toBeTruthy();
    expect(screen.getByText(`Punkt 1 von ${queue.length}`)).toBeTruthy();
    expect(screen.getAllByText(queue[0].message).length).toBeGreaterThan(0);

    const menuItems = screen.getAllByRole('menuitem');
    expect(menuItems.length).toBe(queue.length);
  });

  it('schaltet mit Nächster vor, springt über Dringendster zurück und schliesst bei Escape', () => {
    const state = createDemoState();
    const queue = buildNathinGuideQueue(state);

    render(
      <NathinGuideLauncher
        state={state}
        activeTab="cockpit"
        onSelectGuideAction={vi.fn()}
      />
    );

    fireEvent.click(screen.getByLabelText('Nathin-Guide öffnen'));

    fireEvent.click(screen.getByTitle('Zum nächsten offenen Punkt springen'));
    expect(screen.getByText(`Punkt 2 von ${queue.length}`)).toBeTruthy();

    fireEvent.click(screen.getByTitle('Zurück zum dringendsten Punkt (#1)'));
    expect(screen.getByText(`Punkt 1 von ${queue.length}`)).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('führt beim Klick auf eine Aktion oder einen Listenpunkt direkt zur Zielstelle und schliesst', () => {
    const state = createDemoState();
    const queue = buildNathinGuideQueue(state);
    const onSelectGuideAction = vi.fn();

    render(
      <NathinGuideLauncher
        state={state}
        activeTab="cockpit"
        onSelectGuideAction={onSelectGuideAction}
      />
    );

    fireEvent.click(screen.getByLabelText('Nathin-Guide öffnen'));
    const items = screen.getAllByRole('menuitem');
    fireEvent.click(items[1]);

    expect(onSelectGuideAction).toHaveBeenCalledTimes(1);
    expect(onSelectGuideAction).toHaveBeenCalledWith(queue[1]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('blendet sich vollständig aus, wenn showNathin false ist', () => {
    const state = createDemoState();
    state.meta.showNathin = false;

    const { container } = render(
      <NathinGuideLauncher
        state={state}
        activeTab="cockpit"
        onSelectGuideAction={vi.fn()}
      />
    );

    expect(container.firstChild).toBeNull();
  });
});
