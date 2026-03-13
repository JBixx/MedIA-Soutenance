import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

interface QRCodeVisualProps {
  data: string;
  size?: number;
}

// Simple hash function to generate deterministic pattern from data
function simpleHash(str: string): number[] {
  let hash = 0;
  const result: number[] = [];
  for (let i = 0; i < 225; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i % str.length)) | 0;
    result.push(Math.abs(hash) % 2);
  }
  return result;
}

export default function QRCodeVisual({ data, size = 200 }: QRCodeVisualProps) {
  const gridSize = 15;
  const cellSize = (size - 24) / gridSize; // 24px padding for border
  const hashPattern = simpleHash(data);

  const isPositionMarker = (row: number, col: number, cornerRow: number, cornerCol: number) => {
    const r = row - cornerRow;
    const c = col - cornerCol;
    if (r < 0 || r > 6 || c < 0 || c > 6) return false;
    // Outer black square
    if (r === 0 || r === 6 || c === 0 || c === 6) return true;
    // Inner white
    if (r === 1 || r === 5 || c === 1 || c === 5) return false;
    // Middle black
    if (r >= 2 && r <= 4 && c >= 2 && c <= 4) return true;
    return false;
  };

  const isInCorner = (row: number, col: number) => {
    return (
      isPositionMarker(row, col, 0, 0) ||
      isPositionMarker(row, col, 0, 8) ||
      isPositionMarker(row, col, 8, 0)
    );
  };

  const getCellColor = (row: number, col: number): 'black' | 'white' => {
    if (isInCorner(row, col)) {
      const inTopLeft = row <= 6 && col <= 6;
      const inTopRight = row <= 6 && col >= 8;
      const inBottomLeft = row >= 8 && col <= 6;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const cr = inTopLeft ? 0 : inTopRight ? 0 : 8;
        const cc = inTopLeft ? 0 : inTopRight ? 8 : 0;
        return isPositionMarker(row, col, cr, cc) ? 'black' : 'white';
      }
    }
    const idx = row * gridSize + col;
    return hashPattern[idx] === 1 ? 'black' : 'white';
  };

  const gridWidth = size - 24;

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 8 }]}>
      <View style={[styles.grid, { width: gridWidth }]}>
        {Array.from({ length: gridSize }).map((_, row) =>
          Array.from({ length: gridSize }).map((_, col) => (
            <View
              key={`${row}-${col}`}
              style={[
                styles.cell,
                {
                  width: cellSize,
                  height: cellSize,
                  backgroundColor: getCellColor(row, col) === 'black' ? colors.black : colors.white,
                },
              ]}
            />
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.neutral.border,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignSelf: 'center',
  },
  cell: {
    borderRadius: 1,
  },
});
