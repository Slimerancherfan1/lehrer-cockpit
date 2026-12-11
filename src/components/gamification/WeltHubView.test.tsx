import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createDemoState } from '../../data/demoState';
import { WeltHubView } from './WeltHubView';

describe('WeltHubView', () => {
  afterEach(() => {
    cleanup();
  });

  const noop = vi.fn();

  function renderHub(
    subTab: 'world' | 'shop' | 'quests' | 'avatar' | 'faith' = 'world',
    coins = 0
  ) {
    const state = createDemoState();
    state.gamification.coins = coins;
    const onSelectSubTab = vi.fn();
    const onBuildStructure = vi.fn();
    const onClaimQuest = vi.fn();

    render(
      <WeltHubView
        state={state}
        subTab={subTab}
        onSelectSubTab={onSelectSubTab}
        onClaimQuest={onClaimQuest}
        onClaimBossChest={noop}
        onBuildStructure={onBuildStructure}
        onUpgradeStructure={noop}
        onRemoveStructure={noop}
        onHarvestTile={noop}
        onHarvestAll={noop}
        onBuyReward={noop}
        onRedeemVoucher={noop}
        onAddCustomReward={noop}
        onDeleteCustomReward={noop}
        onPinReward={noop}
        onUpdateChfSettings={noop}
        onUpdateAvatar={noop}
        onBuyCosmetic={noop}
        onEquipCosmetic={noop}
        onBuyTheme={noop}
        onEquipTheme={noop}
        onClaimDailyBlessing={noop}
        onAddGratitude={noop}
        onCompleteSelfcare={noop}
        onAddCustomVerse={noop}
        onAddCustomQuest={noop}
        onCompleteCustomQuest={noop}
        onDeleteCustomQuest={noop}
        onResetDailyQuests={noop}
        onResetWeeklyQuests={noop}
        onResetGamification={noop}
        onShowToast={noop}
      />
    );

    return { onSelectSubTab, onBuildStructure, onClaimQuest, state };
  }

  it('zeigt Level 0 und 0 Coins beim frischen Start und lässt auf einem Feld bauen', () => {
    renderHub('world', 0);
    expect(screen.getByText('Lv. 0')).toBeTruthy();
    expect(screen.getAllByText('0').length).toBeGreaterThanOrEqual(2);
    cleanup();

    const { onBuildStructure } = renderHub('world', 100);
    expect(screen.getAllByText('100').length).toBeGreaterThanOrEqual(1);

    const buildButtons = screen.getAllByRole('button', { name: 'Bauen' });
    expect(buildButtons.length).toBeGreaterThan(0);
    fireEvent.click(buildButtons[0]);
    expect(onBuildStructure).toHaveBeenCalledTimes(1);
  });

  it('zeigt Reallife-Shop (inkl. Glaubens-Belohnungen), Quests & Avatar-Studio', () => {
    const { onSelectSubTab } = renderHub('shop', 200);
    expect(screen.getByText('30 Min. ungestörte Zeit mit Gott')).toBeTruthy();
    expect(screen.getAllByText('Lieblings-Kaffee & feiner Snack').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Avatar & Stile/i }));
    expect(onSelectSubTab).toHaveBeenCalledWith('avatar');
  });

  it('zeigt Quests & Wochen-Boss und ermöglicht das Einsammeln von Quest-Loot', () => {
    const state = createDemoState();
    state.gamification.quests[0].current = 1;
    state.gamification.quests[0].completed = true;
    const onClaimQuest = vi.fn();

    render(
      <WeltHubView
        state={state}
        subTab="quests"
        onSelectSubTab={noop}
        onClaimQuest={onClaimQuest}
        onClaimBossChest={noop}
        onBuildStructure={noop}
        onUpgradeStructure={noop}
        onRemoveStructure={noop}
        onHarvestTile={noop}
        onHarvestAll={noop}
        onBuyReward={noop}
        onRedeemVoucher={noop}
        onAddCustomReward={noop}
        onDeleteCustomReward={noop}
        onPinReward={noop}
        onUpdateChfSettings={noop}
        onUpdateAvatar={noop}
        onBuyCosmetic={noop}
        onEquipCosmetic={noop}
        onBuyTheme={noop}
        onEquipTheme={noop}
        onClaimDailyBlessing={noop}
        onAddGratitude={noop}
        onCompleteSelfcare={noop}
        onAddCustomVerse={noop}
        onAddCustomQuest={noop}
        onCompleteCustomQuest={noop}
        onDeleteCustomQuest={noop}
        onResetDailyQuests={noop}
        onResetWeeklyQuests={noop}
        onResetGamification={noop}
        onShowToast={noop}
      />
    );

    expect(screen.getByText(/Wochen-Boss/i)).toBeTruthy();
    const claimBtn = screen.getByRole('button', { name: 'Loot abholen!' });
    fireEvent.click(claimBtn);
    expect(onClaimQuest).toHaveBeenCalledWith(state.gamification.quests[0].id);
  });
});
