/** @vitest-environment jsdom */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { STORAGE_KEY, loadSoundPref } from '../src/storage/gameStorage';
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
    expect(saved.dice).toEqual([2, 2]);
    expect(saved.rollSeq).toBe(1);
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
});
