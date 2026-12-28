// Temaya göre sahne renkleri ve yazı tipi. Hareketler ortaktır; yalnızca görünüm değişir.
import type { ThemeId } from '../../types';

export interface Skin {
  font: string;
  bulbs: string[];
  ice: [string, string, string, string];
  iceEdge: string;
  bottle: { body: string; edge: string; cap: string; label: string; mark: string };
  table: { leg: string; rim: string; top: string; dots: string };
  curtain: { base: string; fold: string; trim: string };
  chair: { frame: string; seat: string; arm: string; stud: string };
  balls: [string, string, string, string, string];
  moon: string;
  house: { wall: string; roof: string; edge: string; window: string };
}

export const SKINS: Record<ThemeId, Skin> = {
  christmas: {
    font: 'Berkshire Swash',
    bulbs: ['#ff4d5a', '#ffd166', '#4ade80', '#60a5fa'],
    ice: ['#e9fbff', '#9fdcf5', '#5fb3df', '#bfeeff'],
    iceEdge: '#f4fdff',
    bottle: { body: '#1f9d55', edge: '#bbf7d0', cap: '#ffd166', label: '#c81e3a', mark: '#ffd166' },
    table: { leg: '#5a3418', rim: '#7a4a24', top: '#c81e3a', dots: '#fff' },
    curtain: { base: '#a3122c', fold: '#7d0c20', trim: '#fff' },
    chair: { frame: '#8f1029', seat: '#c81e3a', arm: '#a3122c', stud: '#ffd166' },
    balls: ['#c81e3a', '#2563eb', '#16a34a', '#9333ea', '#ea8a0c'],
    moon: '#fff3c4',
    house: { wall: '#6b3f2a', roof: '#8f1029', edge: '#fff', window: '#ffd166' },
  },
  neon: {
    font: 'Tilt Neon',
    bulbs: ['#ff2bd6', '#21e6ff', '#b4ff39', '#21e6ff'],
    ice: ['#f0fdff', '#5cf0ff', '#8a5cff', '#ff8be8'],
    iceEdge: '#21e6ff',
    bottle: { body: '#2b0f5c', edge: '#21e6ff', cap: '#ff2bd6', label: '#ff2bd6', mark: '#fff' },
    table: { leg: '#21e6ff', rim: '#170d3a', top: '#2b1668', dots: '#ff2bd6' },
    curtain: { base: '#3b1270', fold: '#2a0b55', trim: '#21e6ff' },
    chair: { frame: '#5a1d8f', seat: '#ff2bd6', arm: '#8a2bc2', stud: '#21e6ff' },
    balls: ['#ff2bd6', '#21a8ff', '#22c55e', '#8a5cff', '#ff7a45'],
    moon: '#ff8be8',
    house: { wall: '#1b0f45', roof: '#3b1270', edge: '#21e6ff', window: '#ff2bd6' },
  },
  halloween: {
    font: 'Eater',
    bulbs: ['#ff7a00', '#9d4edd', '#ff7a00', '#7bd88f'],
    ice: ['#f1ffe8', '#a8e6a1', '#4f9d69', '#c9f7b5'],
    iceEdge: '#e4ffd9',
    bottle: { body: '#4a1d6e', edge: '#d8b4fe', cap: '#ff7a00', label: '#ff7a00', mark: '#1c0b00' },
    table: { leg: '#2b1608', rim: '#3d220c', top: '#5b2a86', dots: '#ff7a00' },
    curtain: { base: '#4a1d6e', fold: '#321049', trim: '#ff7a00' },
    chair: { frame: '#2a1238', seat: '#5b2a86', arm: '#43205f', stud: '#ff7a00' },
    balls: ['#ff7a00', '#7b2cbf', '#3a9d4f', '#b5179e', '#e85d04'],
    moon: '#ffd27a',
    house: { wall: '#2b1a2f', roof: '#14081c', edge: '#5b2a86', window: '#ff9e2c' },
  },
  obsidian: {
    font: 'Cinzel',
    bulbs: ['#c9d1e0', '#6c8cff', '#eceef2', '#6c8cff'],
    ice: ['#8b93a7', '#2a2f3d', '#0d0f14', '#59627a'],
    iceEdge: '#c9d1e0',
    bottle: { body: '#14171f', edge: '#c9d1e0', cap: '#6c8cff', label: '#2b3350', mark: '#eceef2' },
    table: { leg: '#3a404d', rim: '#08090c', top: '#1b1e24', dots: '#c9d1e0' },
    curtain: { base: '#14171f', fold: '#0a0b0f', trim: '#c9d1e0' },
    chair: { frame: '#1b1e24', seat: '#2b3350', arm: '#232839', stud: '#c9d1e0' },
    balls: ['#3a4157', '#2b3f7a', '#44506a', '#39306b', '#525a6b'],
    moon: '#dfe5f2',
    house: { wall: '#171a22', roof: '#07080b', edge: '#8b919d', window: '#6c8cff' },
  },
};
