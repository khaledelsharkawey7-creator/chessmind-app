import React from 'react';
import { PieceStyleId, useBoardAppearance } from '../utils/boardPolish';

export type PieceCode =
  | 'wK'
  | 'wQ'
  | 'wR'
  | 'wB'
  | 'wN'
  | 'wP'
  | 'bK'
  | 'bQ'
  | 'bR'
  | 'bB'
  | 'bN'
  | 'bP';

interface PieceSvgProps {
  piece: PieceCode;
  className?: string;
  styleVariant?: PieceStyleId;
}

/**
 * Clean minimalist geometric "Modern" piece silhouettes (100% cross-free).
 */
const ModernPieceSvg: React.FC<{ piece: PieceCode; className: string }> = ({
  piece,
  className,
}) => {
  const isWhite = piece.startsWith('w');
  const fill = isWhite ? '#FAF8F3' : '#232629';
  const stroke = isWhite ? '#1E2226' : '#0F1113';
  const accent = isWhite ? '#1E2226' : '#D9D6CE';
  const type = piece[1];

  switch (type) {
    case 'P':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label={isWhite ? 'White Pawn' : 'Black Pawn'}>
          <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="22.5" cy="14" r="5.3" />
            <path d="M 16.5,22.5 L 28.5,22.5 L 31,34.5 L 14,34.5 Z" />
            <rect x="11.5" y="34.5" width="22" height="4.5" rx="2.2" />
          </g>
        </svg>
      );

    case 'R':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label={isWhite ? 'White Rook' : 'Black Rook'}>
          <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 11,9.5 H 16 V 13 H 20 V 9.5 H 25 V 13 H 29 V 9.5 H 34 V 17 H 11 Z" />
            <path d="M 14,17 H 31 L 32.5,34 H 12.5 Z" />
            <rect x="10" y="34" width="25" height="5" rx="2" />
            {!isWhite && <line x1="14" y1="17" x2="31" y2="17" stroke={accent} strokeWidth="1.2" />}
          </g>
        </svg>
      );

    case 'N':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label={isWhite ? 'White Knight' : 'Black Knight'}>
          <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 13,34.5 C 14,27 18.5,24.5 21.5,21.5 L 12.5,24 C 9.8,24.5 8.5,22.5 9.5,19.8 L 15,11.5 L 16.5,7.5 L 21.5,10.5 C 29.5,10.8 34.5,17.5 34,34.5 Z" />
            <rect x="10.5" y="34.5" width="24.5" height="4.5" rx="2" />
            <circle cx="17.5" cy="14.8" r="1.4" fill={accent} stroke="none" />
          </g>
        </svg>
      );

    case 'B':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label={isWhite ? 'White Bishop' : 'Black Bishop'}>
          <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="22.5" cy="8.2" r="2.7" />
            <path d="M 22.5,11.2 C 15.2,14.5 13.5,23.5 16.2,30 H 28.8 C 31.5,23.5 29.8,14.5 22.5,11.2 Z" />
            <path d="M 19.2,21.2 L 25.8,15.5" fill="none" stroke={accent} strokeWidth="2.1" />
            <rect x="12.5" y="30" width="20" height="4.2" rx="1.8" />
            <rect x="9.5" y="34.5" width="26" height="4.5" rx="2.2" />
          </g>
        </svg>
      );

    case 'Q':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label={isWhite ? 'White Queen' : 'Black Queen'}>
          <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="8" cy="13.5" r="2.1" />
            <circle cx="15.2" cy="10.2" r="2.1" />
            <circle cx="22.5" cy="8.8" r="2.2" />
            <circle cx="29.8" cy="10.2" r="2.1" />
            <circle cx="37" cy="13.5" r="2.1" />
            <path d="M 11.5,31 L 8.8,16.2 L 16,24.5 L 15.8,12.8 L 22.5,23.5 L 29.2,12.8 L 29,24.5 L 36.2,16.2 L 33.5,31 Z" />
            <rect x="10.5" y="31" width="24" height="3.6" rx="1.6" />
            <rect x="9.5" y="34.8" width="26" height="4.2" rx="2" />
            {!isWhite && <line x1="12" y1="31" x2="33" y2="31" stroke={accent} strokeWidth="1.2" />}
          </g>
        </svg>
      );

    case 'K':
    default:
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label={isWhite ? 'White King' : 'Black King'}>
          <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            {/* Circular royal finial sphere (strictly cross-free) */}
            <circle cx="22.5" cy="7.6" r="2.9" />
            <rect x="19.8" y="10.8" width="5.4" height="3" rx="1.2" />
            <path d="M 11.5,31.5 C 7.5,26.5 7,18.5 12.8,15.5 C 16.5,13.6 20.5,16 22.5,20 C 24.5,16 28.5,13.6 32.2,15.5 C 38,18.5 37.5,26.5 33.5,31.5 Z" />
            <line x1="22.5" y1="20" x2="22.5" y2="31.5" stroke={accent} strokeWidth="1.6" />
            <rect x="10.5" y="31.5" width="24" height="3.5" rx="1.6" />
            <rect x="9.5" y="35" width="26" height="4" rx="2" />
          </g>
        </svg>
      );
  }
};

/**
 * Local inline SVG Chess Pieces in classic Staunton / cburnett style OR Modern geometric style,
 * strictly 100% cross-free:
 * - King (wK, bK): Crown topped with a clean circular finial sphere (NO cross).
 * - Bishop (wB, bB): Classic diagonal mitre cut only (NO cross).
 */
export const ChessPieceSvg: React.FC<PieceSvgProps> = ({
  piece,
  className = 'w-full h-full select-none pointer-events-none',
  styleVariant,
}) => {
  const { pieceStyle } = useBoardAppearance();
  const activeStyle = styleVariant ?? pieceStyle;

  if (activeStyle === 'modern') {
    return <ModernPieceSvg piece={piece} className={className} />;
  }

  switch (piece) {
    case 'wP':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="White Pawn">
          <path
            d="M 22.5,9 C 19.5,9 17,11.5 17,14.5 C 17,16.8 18.4,18.7 20.4,19.5 C 17.5,20.8 15.5,23.8 15.5,27.5 C 15.5,29.5 16.5,31.2 18,32.2 L 13.5,36.5 L 31.5,36.5 L 27,32.2 C 28.5,31.2 29.5,29.5 29.5,27.5 C 29.5,23.8 27.5,20.8 24.6,19.5 C 26.6,18.7 28,16.8 28,14.5 C 28,11.5 25.5,9 22.5,9 z"
            fill="#FAF8F2"
            stroke="#1C1E1B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 12,38.5 L 33,38.5"
            stroke="#1C1E1B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'bP':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="Black Pawn">
          <path
            d="M 22.5,9 C 19.5,9 17,11.5 17,14.5 C 17,16.8 18.4,18.7 20.4,19.5 C 17.5,20.8 15.5,23.8 15.5,27.5 C 15.5,29.5 16.5,31.2 18,32.2 L 13.5,36.5 L 31.5,36.5 L 27,32.2 C 28.5,31.2 29.5,29.5 29.5,27.5 C 29.5,23.8 27.5,20.8 24.6,19.5 C 26.6,18.7 28,16.8 28,14.5 C 28,11.5 25.5,9 22.5,9 z"
            fill="#252825"
            stroke="#111311"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 16.5,34.5 L 28.5,34.5"
            stroke="#D6D3C9"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M 12,38.5 L 33,38.5"
            stroke="#111311"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'wR':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="White Rook">
          <g
            fill="#FAF8F2"
            stroke="#1C1E1B"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 z" />
            <path d="M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 z" />
            <path d="M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14" />
            <path d="M 34,14 L 31,17 L 14,17 L 11,14" />
            <path d="M 31,17 L 31,29.5 L 14,29.5 L 14,17" />
            <path d="M 31,29.5 L 32.5,32 L 12.5,32 L 14,29.5" />
            <path d="M 11,14 L 34,14" fill="none" />
          </g>
        </svg>
      );

    case 'bR':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="Black Rook">
          <g
            fill="#252825"
            stroke="#111311"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 z" />
            <path d="M 12.5,32 L 14,29.5 L 31,29.5 L 32.5,32 L 12.5,32 z" />
            <path d="M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 z" />
            <path d="M 14,29.5 L 14,16.5 L 31,16.5 L 31,29.5 L 14,29.5 z" />
            <path d="M 14,16.5 L 11,14 L 34,14 L 31,16.5 L 14,16.5 z" />
            <path d="M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14 L 11,14 z" />
            <path d="M 12,35.5 L 33,35.5" stroke="#D6D3C9" strokeWidth="1.1" />
            <path d="M 13,31.5 L 32,31.5" stroke="#D6D3C9" strokeWidth="1.1" />
            <path d="M 14,29.5 L 31,29.5" stroke="#D6D3C9" strokeWidth="1.1" />
            <path d="M 14,16.5 L 31,16.5" stroke="#D6D3C9" strokeWidth="1.1" />
            <path d="M 11,14 L 34,14" stroke="#D6D3C9" strokeWidth="1.1" />
          </g>
        </svg>
      );

    case 'wN':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="White Knight">
          <g
            fill="#FAF8F2"
            stroke="#1C1E1B"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" />
            <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" />
            <circle cx="15" cy="14" r="1.2" fill="#1C1E1B" />
          </g>
        </svg>
      );

    case 'bN':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="Black Knight">
          <g
            fill="#252825"
            stroke="#111311"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" />
            <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" />
            <circle cx="15" cy="14" r="1.3" fill="#ECEAE2" stroke="none" />
            <path
              d="M 24.55,10.4 L 24.1,11.85 L 24.6,12 C 27.75,13 30.25,14.49 32.5,18.75 C 34.75,23.01 35.75,29.06 35.25,39 L 35.2,39.5 L 37.45,39.5 L 37.5,39 C 38,28.94 36.62,22.15 34.25,17.66 C 31.88,13.17 28.46,11.02 25.06,10.5 L 24.55,10.4 z"
              fill="#D6D3C9"
              stroke="none"
            />
          </g>
        </svg>
      );

    case 'wB':
      // White Bishop with classic diagonal slit only (NO cross)
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="White Bishop">
          <g
            fill="#FAF8F2"
            stroke="#1C1E1B"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.646,38.99 6.677,38.97 6,38 C 7.354,36.06 9,36 9,36 z" />
            <path d="M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 z" />
            <circle cx="22.5" cy="8" r="2.3" />
            {/* Classic diagonal mitre slit — strictly no cross */}
            <path
              d="M 18.5,19 L 25,14"
              fill="none"
              stroke="#1C1E1B"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <path
              d="M 17.5,26 L 27.5,26 M 15,30 L 30,30"
              fill="none"
              stroke="#1C1E1B"
              strokeWidth="1.5"
            />
          </g>
        </svg>
      );

    case 'bB':
      // Black Bishop with classic diagonal slit only (NO cross)
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="Black Bishop">
          <g
            fill="#252825"
            stroke="#111311"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.646,38.99 6.677,38.97 6,38 C 7.354,36.06 9,36 9,36 z" />
            <path d="M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 z" />
            <circle cx="22.5" cy="8" r="2.3" />
            {/* Classic diagonal mitre slit — strictly no cross */}
            <path
              d="M 18.5,19 L 25,14"
              fill="none"
              stroke="#ECEAE2"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <path
              d="M 17.5,26 L 27.5,26 M 15,30 L 30,30"
              fill="none"
              stroke="#D6D3C9"
              strokeWidth="1.3"
            />
          </g>
        </svg>
      );

    case 'wQ':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="White Queen">
          <g
            fill="#FAF8F2"
            stroke="#1C1E1B"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="6" cy="12" r="2" />
            <circle cx="14" cy="9" r="2" />
            <circle cx="22.5" cy="8" r="2" />
            <circle cx="31" cy="9" r="2" />
            <circle cx="39" cy="12" r="2" />
            <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38,14 L 31,25 L 31,11 L 25.5,24.5 L 22.5,9.5 L 19.5,24.5 L 14,11 L 14,25 L 7,14 L 9,26 z" />
            <path d="M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 10.5,36 10.5,36 C 9,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 z" />
            <path d="M 11.5,30 C 15,29 30,29 33.5,30" fill="none" />
            <path d="M 12,33.5 C 18,32.5 27,32.5 33,33.5" fill="none" />
          </g>
        </svg>
      );

    case 'bQ':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="Black Queen">
          <g
            fill="#252825"
            stroke="#111311"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="6" cy="12" r="2" />
            <circle cx="14" cy="9" r="2" />
            <circle cx="22.5" cy="8" r="2" />
            <circle cx="31" cy="9" r="2" />
            <circle cx="39" cy="12" r="2" />
            <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38,14 L 31,25 L 31,11 L 25.5,24.5 L 22.5,9.5 L 19.5,24.5 L 14,11 L 14,25 L 7,14 L 9,26 z" />
            <path d="M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 10.5,36 10.5,36 C 9,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 z" />
            <path
              d="M 11.5,30 C 15,29 30,29 33.5,30"
              fill="none"
              stroke="#D6D3C9"
              strokeWidth="1.2"
            />
            <path
              d="M 12,33.5 C 18,32.5 27,32.5 33,33.5"
              fill="none"
              stroke="#D6D3C9"
              strokeWidth="1.2"
            />
            <path
              d="M 10.5,36 C 18,35 27,35 34,36"
              fill="none"
              stroke="#D6D3C9"
              strokeWidth="1.2"
            />
          </g>
        </svg>
      );

    case 'wK':
      // White King: Crown topped with a smooth circular finial sphere & royal ridge (ZERO cross)
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="White King">
          <g
            fill="#FAF8F2"
            stroke="#1C1E1B"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Circular royal finial sphere & collar at top of crown (NO cross) */}
            <path d="M 19.5,12.5 L 25.5,12.5 L 24.5,10 L 20.5,10 Z" />
            <circle cx="22.5" cy="7.2" r="2.8" />
            {/* Crown body */}
            <path d="M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25" />
            <path d="M 11.5,37 C 17,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,16 9.5,13 6.5,19.5 C 3.5,25.5 11.5,29.5 11.5,29.5 L 11.5,37 z" />
            <path d="M 11.5,30 C 17,27 27,27 32.5,30" fill="none" />
            <path d="M 11.5,33.5 C 17,30.5 27,30.5 32.5,33.5" fill="none" />
            <path d="M 11.5,37 C 17,34 27,34 32.5,37" fill="none" />
          </g>
        </svg>
      );

    case 'bK':
      // Black King: Crown topped with a smooth circular finial sphere & royal ridge (ZERO cross)
      return (
        <svg viewBox="0 0 45 45" className={className} aria-label="Black King">
          <g
            fill="#252825"
            stroke="#111311"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Circular royal finial sphere & collar at top of crown (NO cross) */}
            <path d="M 19.5,12.5 L 25.5,12.5 L 24.5,10 L 20.5,10 Z" />
            <circle cx="22.5" cy="7.2" r="2.8" />
            {/* Crown body */}
            <path d="M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25" />
            <path d="M 11.5,37 C 17,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,16 9.5,13 6.5,19.5 C 3.5,25.5 11.5,29.5 11.5,29.5 L 11.5,37 z" />
            <path
              d="M 20.5,15.5 C 20.5,15.5 22.5,13.5 24.5,15.5"
              fill="none"
              stroke="#D6D3C9"
              strokeWidth="1.2"
            />
            <path
              d="M 11.5,30 C 17,27 27,27 32.5,30"
              fill="none"
              stroke="#D6D3C9"
              strokeWidth="1.2"
            />
            <path
              d="M 11.5,33.5 C 17,30.5 27,30.5 32.5,33.5"
              fill="none"
              stroke="#D6D3C9"
              strokeWidth="1.2"
            />
            <path
              d="M 11.5,37 C 17,34 27,34 32.5,37"
              fill="none"
              stroke="#D6D3C9"
              strokeWidth="1.2"
            />
          </g>
        </svg>
      );
  }
};
