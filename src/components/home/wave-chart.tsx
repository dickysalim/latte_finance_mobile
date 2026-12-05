import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { useTween } from '@/lib/useTween';
import { colors } from '@/theme';

const H = 130;
const PAD_Y = 14;
const SIDE = 18;

/** An S curve between two points, flat at both. */
const smooth = ([ax, ay]: number[], [bx, by]: number[]) => `C${(ax! + bx!) / 2},${ay} ${(ax! + bx!) / 2},${by} ${bx},${by}`;

/**
 * The change of each month as a wave: green above the dashed zero line, red below. The dot marks the picked month.
 * Changing the figures reshapes the line and the dot travels to its place. `muted` draws it grey, for hidden amounts.
 */
export function WaveChart({ values, picked, muted, width, wait = 0 }: { values: number[]; picked: number; muted: boolean; width: number; wait?: number }) {
  const high = Math.max(0, ...values);
  const low = Math.min(0, ...values);
  const flat = !high && !low;
  const grey = muted || flat;
  const y = (v: number) => (flat ? H / 2 : PAD_Y + ((high - v) / (high - low)) * (H - PAD_Y * 2));
  const step = (width - SIDE * 2) / Math.max(1, values.length);
  const dot = [SIDE + step * picked + step / 2, y(values[picked] ?? 0)];
  const moved = useTween([...values.map((v) => (grey && !flat ? H / 2 : y(v))), grey ? H / 2 : y(0), dot[0]!, grey && !flat ? H / 2 : dot[1]!], 320, wait);
  const zero = moved[values.length]!;
  const points = moved.slice(0, values.length).map((py, i) => [SIDE + step * i + step / 2, py]);
  if (!width || !points.length) return <View style={styles.box} />;
  const line = `M0,${points[0]![1]}L${points[0]!.join(',')}${points.slice(1).map((p, i) => smooth(points[i]!, p)).join('')}L${width},${points.at(-1)![1]}`;
  const area = `${line}L${width},${zero}L0,${zero}Z`;
  const half = (id: string, color: string) => (
    <G clipPath={`url(#${id})`}>
      <Path d={area} fill={color} fillOpacity={0.13} />
      <Path d={line} stroke={color} strokeWidth={2} fill="none" />
    </G>
  );
  const value = values[picked] ?? 0;
  return (
    <View style={styles.box}>
      <Svg width={width} height={H}>
        <Defs>
          <ClipPath id="wave-up">
            <Rect x={0} y={0} width={width} height={zero + 1} />
          </ClipPath>
          <ClipPath id="wave-down">
            <Rect x={0} y={zero + 1} width={width} height={H} />
          </ClipPath>
        </Defs>
        {grey ? (
          <>
            <Path d={area} fill={colors.latte500} fillOpacity={0.12} />
            <Path d={line} stroke={colors.latte400} strokeWidth={2} fill="none" />
          </>
        ) : (
          <>
            {half('wave-up', colors.green600)}
            {half('wave-down', colors.red600)}
          </>
        )}
        <Line x1={0} x2={width} y1={zero} y2={zero} stroke={colors.latte300} strokeDasharray="3 3" />
        <SvgText x={6} y={zero - 4} fontSize={9} fill={colors.latte500}>
          0
        </SvgText>
        <Circle cx={moved[values.length + 1]} cy={moved[values.length + 2]} r={6} fill={grey ? colors.latte500 : value < 0 ? colors.red600 : colors.green600} stroke={colors.white} strokeWidth={2.5} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ box: { height: H } });
