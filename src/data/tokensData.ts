import type { TokenDefinition, TokenId } from '../types/game';

export const TOKENS: readonly TokenDefinition[] = [
  { id: 'car', name: 'Xe hơi' },
  { id: 'hat', name: 'Mũ chóp' },
  { id: 'ship', name: 'Tàu thủy' },
  { id: 'dog', name: 'Chú chó' },
  { id: 'boot', name: 'Giày bốt' },
  { id: 'wheelbarrow', name: 'Xe cút kít' },
];

export const PLAYER_COLORS: readonly { id: string; name: string; hex: string }[] = [
  { id: 'red', name: 'Đỏ', hex: '#D32F2F' },
  { id: 'blue', name: 'Xanh dương', hex: '#1976D2' },
  { id: 'green', name: 'Xanh lá', hex: '#2E7D32' },
  { id: 'purple', name: 'Tím', hex: '#7B1FA2' },
  { id: 'orange', name: 'Cam', hex: '#E65100' },
  { id: 'teal', name: 'Xanh ngọc', hex: '#00838F' },
];

export function getTokenName(id: TokenId): string {
  return TOKENS.find((token) => token.id === id)?.name ?? id;
}
