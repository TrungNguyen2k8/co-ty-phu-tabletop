/** @vitest-environment jsdom */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { createNewGameState } from '../src/engine/gameEngine';
import { STORAGE_KEY, loadSoundPref, saveGameState } from '../src/storage/gameStorage';
import type { GameState } from '../src/types/game';

function startStandardGame(p1Name = 'Minh', p2Name = 'Lan') {
  const p1Input = screen.getByLabelText('Tên người chơi', { selector: '#setup-name-p1' });
  const p2Input = screen.getByLabelText('Tên người chơi', { selector: '#setup-name-p2' });
  fireEvent.change(p1Input, { target: { value: p1Name } });
  fireEvent.change(p2Input, { target: { value: p2Name } });
  fireEvent.click(screen.getByRole('button', { name: 'BẮT ĐẦU VÁN CHƠI' }));
}

describe('App integration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders SetupScreen, customizes player names, and enters tabletop shell', () => {
    render(<App />);

    expect(screen.getByText('CỜ TỶ PHÚ')).toBeInTheDocument();

    startStandardGame('An', 'Bình');

    const shell = document.querySelector('.tabletop-shell');
    expect(shell).toBeInTheDocument();
    expect(document.querySelector('.player-slot--p1 .player-stage')).toBeInTheDocument();
    expect(document.querySelector('.player-slot--p2 .player-stage')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Bàn cờ Cờ Tỷ Phú' })).toBeInTheDocument();
    expect(screen.getByText('An')).toBeInTheDocument();
    expect(screen.getByText('Bình')).toBeInTheDocument();
  });

  it('rolls dice, animates token movement, updates state, and persists to localStorage', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2); // Deterministic die face = 2 -> total 4

    render(<App />);
    startStandardGame('Minh', 'Lan');

    const rollBtn = screen.getByRole('button', { name: /Chạm để đổ xúc xắc/i });
    fireEvent.click(rollBtn);

    // Dice roll animation is in progress
    expect(screen.getByRole('status', { name: /Đang đổ xúc xắc/i })).toBeInTheDocument();

    // Finish dice tumble (520ms) and step-by-step pawn hop (4 steps * 140ms + settle)
    act(() => {
      vi.advanceTimersByTime(520);
    });
    act(() => {
      vi.advanceTimersByTime(140 * 6);
    });

    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    const saved = JSON.parse(raw as string) as GameState;
    expect(saved.phase).not.toBe('SETUP');
    expect(saved.players.p1.name).toBe('Minh');
    expect(saved.players.p1.position).toBe(4);
    expect(saved.players.p1.cash).toBe(1350); // auto-deducts min($200, 10% of $1500 = $150)
    expect(saved.dice).toEqual([2, 2]);
    expect(saved.rollSeq).toBe(1);
    const popup = document.querySelector('.board-effect-popup--loss');
    expect(popup).not.toBeNull();
    expect(popup?.textContent).toBe('-$150');
  });

  it('opens paper Title Deed modal rotated to active player for purchasable tiles and ignores corners', () => {
    render(<App />);
    startStandardGame('Minh', 'Lan');

    // Non-purchasable corner tile should not open modal
    fireEvent.click(screen.getByRole('button', { name: 'BẮT ĐẦU' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Purchasable property tile opens rotated Title Deed modal
    fireEvent.click(screen.getByRole('button', { name: /NGUYỄN HUỆ/i }));
    const dialog = screen.getByRole('dialog', { name: /Thông tin ô NGUYỄN HUỆ/i });
    expect(dialog).toBeInTheDocument();
    expect(dialog.querySelector('.title-deed-card--p1')).toBeInTheDocument();
    expect(dialog).toHaveTextContent('$400');

    // Close modal cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('auto-restores an in-progress match from localStorage on remount (reload simulation)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.05); // Die face = 1 -> total 2

    const first = render(<App />);
    startStandardGame('Hùng', 'Trang');

    fireEvent.click(screen.getByRole('button', { name: /Chạm để đổ xúc xắc/i }));
    act(() => {
      vi.advanceTimersByTime(520);
    });
    act(() => {
      vi.advanceTimersByTime(140 * 4);
    });

    const beforeReload = JSON.parse(localStorage.getItem(STORAGE_KEY) as string) as GameState;
    expect(beforeReload.players.p1.position).toBe(2);

    // Simulate page reload
    first.unmount();
    render(<App />);

    expect(screen.queryByRole('button', { name: 'BẮT ĐẦU VÁN CHƠI' })).not.toBeInTheDocument();
    expect(document.querySelector('.tabletop-shell')).toBeInTheDocument();
    expect(screen.getByText('Hùng')).toBeInTheDocument();
    expect(screen.getByText('Trang')).toBeInTheDocument();
    expect(screen.getByText(/1 \+ 1 = 2/)).toBeInTheDocument();
  });

  it('toggles sound and fullscreen safely without throwing in jsdom, and confirms new game reset', () => {
    render(<App />);
    startStandardGame('Minh', 'Lan');

    // Sound toggle
    const soundBtn = screen.getByRole('button', { name: 'Tắt âm thanh' });
    fireEvent.click(soundBtn);
    expect(screen.getByRole('button', { name: 'Bật âm thanh' })).toBeInTheDocument();
    expect(loadSoundPref()).toBe(false);

    // Fullscreen toggle should never throw in jsdom
    const fsBtn = screen.getByRole('button', { name: 'Toàn màn hình' });
    expect(() => fireEvent.click(fsBtn)).not.toThrow();

    // New game confirmation inside active player panel
    fireEvent.click(screen.getByRole('button', { name: 'Ván mới' }));
    const confirmBtn = screen.getByRole('button', { name: /Chơi mới|Xác nhận|Bắt đầu lại/i });
    fireEvent.click(confirmBtn);

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(screen.getByRole('button', { name: 'BẮT ĐẦU VÁN CHƠI' })).toBeInTheDocument();
  });

  it('shows Buy and Skip ("Bỏ qua") without auction on unowned property and skips cleanly', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.4); // Die face = 3 -> total 6 (QUANG TRUNG, $100)

    render(<App />);
    startStandardGame('Minh', 'Lan');

    fireEvent.click(screen.getByRole('button', { name: /Chạm để đổ xúc xắc/i }));
    act(() => {
      vi.advanceTimersByTime(520);
    });
    act(() => {
      vi.advanceTimersByTime(140 * 8);
    });

    expect(screen.getByRole('button', { name: 'Mua ($100)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bỏ qua' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Đấu giá/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua' }));

    expect(screen.queryByRole('region', { name: 'Mua bất động sản hoặc bỏ qua' })).not.toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) as string) as GameState;
    expect(saved.properties[6].owner).toBeNull();
    expect(saved.players.p1.cash).toBe(1500);
    expect(saved.phase).toBe('AWAIT_ROLL'); // rolled doubles 3 + 3
  });

  it('opens BuildDecisionOverlay on own property and builds 1 house cleanly', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.4); // Die face = 3 -> total 6 (QUANG TRUNG, houseCost $50)

    const initial = createNewGameState({
      startingCash: 1500,
      p1: { name: 'Minh', tokenId: 'car', color: '#E53935' },
      p2: { name: 'Lan', tokenId: 'hat', color: '#1E88E5' },
    });
    const hydrated: GameState = {
      ...initial,
      players: {
        ...initial.players,
        p1: { ...initial.players.p1, position: 0, cash: 1500 },
      },
      properties: {
        ...initial.properties,
        6: { owner: 'p1', houses: 0 },
      },
    };
    saveGameState(hydrated);

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Chạm để đổ xúc xắc/i }));
    act(() => {
      vi.advanceTimersByTime(520);
    });
    act(() => {
      vi.advanceTimersByTime(140 * 8);
    });

    expect(screen.getByRole('region', { name: 'Xây nhà hoặc bỏ qua' })).toBeInTheDocument();
    const buildBtn = screen.getByRole('button', { name: 'Xây 1 nhà ($50)' });
    expect(buildBtn).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bỏ qua' })).toBeInTheDocument();

    fireEvent.click(buildBtn);

    expect(screen.queryByRole('region', { name: 'Xây nhà hoặc bỏ qua' })).not.toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) as string) as GameState;
    expect(saved.players.p1.cash).toBe(1450);
    expect(saved.properties[6].houses).toBe(1);
    expect(saved.phase).toBe('AWAIT_ROLL'); // rolled doubles 3 + 3
    expect(screen.getByText('Đổ lại (Đôi 1/3)!')).toBeInTheDocument();
  });

  it('opens "Bán nhà / Đất", sells property for 50% with 2-tap confirm, and has zero "Thế chấp" buttons', () => {
    const initial = createNewGameState({
      startingCash: 1500,
      p1: { name: 'Minh', tokenId: 'car', color: '#E53935' },
      p2: { name: 'Lan', tokenId: 'hat', color: '#1E88E5' },
    });
    const hydrated: GameState = {
      ...initial,
      players: {
        ...initial.players,
        p1: { ...initial.players.p1, cash: 1400 },
      },
      properties: {
        ...initial.properties,
        6: { owner: 'p1', houses: 0 }, // QUANG TRUNG, price $100 -> sellValue $50
      },
    };
    saveGameState(hydrated);

    render(<App />);

    const p1Panel = screen.getByRole('region', { name: 'Bảng điều khiển người chơi 1' });
    fireEvent.click(within(p1Panel).getByRole('button', { name: 'Bán nhà / Đất' }));
    expect(screen.getByRole('region', { name: 'Bán nhà và đất' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Thế chấp/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Nhà: 32\/32/i)).not.toBeInTheDocument();

    const sellBtn = screen.getByRole('button', { name: 'Bán đất (+$50)' });
    fireEvent.click(sellBtn);

    // First tap switches to confirmation state without selling yet
    const confirmBtn = screen.getByRole('button', { name: 'Xác nhận?' });
    expect(confirmBtn).toBeInTheDocument();
    let saved = JSON.parse(localStorage.getItem(STORAGE_KEY) as string) as GameState;
    expect(saved.properties[6].owner).toBe('p1');
    expect(saved.players.p1.cash).toBe(1400);

    // Second tap completes sale for 50% and resets ownership to bank
    fireEvent.click(confirmBtn);
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) as string) as GameState;
    expect(saved.properties[6].owner).toBeNull();
    expect(saved.properties[6].houses).toBe(0);
    expect(saved.players.p1.cash).toBe(1450);
  });

  it('removes legacy copy ("Tabletop", "Việt Nam", "16 lá", "Nhà: 32/32") from center board', () => {
    render(<App />);
    startStandardGame('Minh', 'Lan');

    const centerBoard = document.querySelector('.board-center');
    expect(centerBoard).not.toBeNull();
    const text = centerBoard?.textContent ?? '';
    expect(text).not.toContain('Tabletop');
    expect(text).not.toContain('Việt Nam');
    expect(text).not.toContain('16 lá');
    expect(text).not.toContain('Nhà: 32/32');
  });

  it('defers rent deduction and shows -$X popup on pawn tile only after arriving at opponent property', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.4); // 3 + 3 = 6 -> QUANG TRUNG (rent $6)

    const initial = createNewGameState({
      startingCash: 1500,
      p1: { name: 'Minh', tokenId: 'car', color: '#E53935' },
      p2: { name: 'Lan', tokenId: 'hat', color: '#1E88E5' },
    });
    const hydrated: GameState = {
      ...initial,
      players: {
        ...initial.players,
        p1: { ...initial.players.p1, position: 0, cash: 1500 },
        p2: { ...initial.players.p2, position: 0, cash: 1500 },
      },
      properties: {
        ...initial.properties,
        6: { owner: 'p2', houses: 0 },
      },
    };
    saveGameState(hydrated);

    render(<App />);

    const p1Panel = screen.getByRole('region', { name: 'Bảng điều khiển người chơi 1' });
    const p2Panel = screen.getByRole('region', { name: 'Bảng điều khiển người chơi 2' });

    fireEvent.click(screen.getByRole('button', { name: /Chạm để đổ xúc xắc/i }));
    act(() => {
      vi.advanceTimersByTime(520); // dice done, pawn steps onto tile 1
    });
    act(() => {
      vi.advanceTimersByTime(140 * 2); // mid-walk (tile 3)
    });

    expect(within(p1Panel).getByText('$1.500')).toBeInTheDocument();
    expect(within(p2Panel).getByText('$1.500')).toBeInTheDocument();
    expect(document.querySelector('.board-effect-popup')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(140 * 5); // reach tile 6 + arrival pause
    });

    expect(within(p1Panel).getByText('$1.494')).toBeInTheDocument();
    expect(within(p2Panel).getByText('$1.506')).toBeInTheDocument();
    const popup = document.querySelector('.board-effect-popup--loss');
    expect(popup).not.toBeNull();
    expect(popup?.textContent).toBe('-$6');
  });

  it('walks onto Tile 30 (VÀO TÙ), pauses with popup, then sends pawn into Jail (Tile 10)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2); // 2 + 2 = 4 (tile 26 -> 27,28,29,30)

    const initial = createNewGameState({
      startingCash: 1500,
      p1: { name: 'Minh', tokenId: 'car', color: '#E53935' },
      p2: { name: 'Lan', tokenId: 'hat', color: '#1E88E5' },
    });
    const hydrated: GameState = {
      ...initial,
      players: {
        ...initial.players,
        p1: { ...initial.players.p1, position: 26, cash: 1500 },
      },
    };
    saveGameState(hydrated);

    render(<App />);

    const p1Panel = screen.getByRole('region', { name: 'Bảng điều khiển người chơi 1' });

    fireEvent.click(screen.getByRole('button', { name: /Chạm để đổ xúc xắc/i }));
    act(() => {
      vi.advanceTimersByTime(520); // dice done, step 1 (tile 27)
    });
    act(() => {
      vi.advanceTimersByTime(140 * 3); // steps 2 (28), 3 (29), 4 (30) -> paused on Tile 30
    });

    const jailPopup = document.querySelector('.board-effect-popup--jail');
    expect(jailPopup).not.toBeNull();
    expect(jailPopup?.textContent).toBe('VÀO TÙ!');
    expect(within(p1Panel).queryByText(/Ở TÙ 1\/3/)).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(480); // pause ends, flight to tile 10 starts
    });
    expect(within(p1Panel).getByText('Ở TÙ 1/3')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(420); // flight finishes
    });
    expect(within(p1Panel).getByRole('button', { name: 'Kết thúc lượt' })).not.toBeDisabled();
  });
});
