// Songs are data: chords and patterns on a 16-step bar, played by the
// synth voices in audio.js. Notes are MIDI numbers.

// The Gallowwood: slow D minor, tolling bell, a heart that is not hers.
const gallowwood = {
  bpm: 74, bars: 16,
  chords: [[38, 57, 62, 65], [38, 57, 62, 65], [34, 58, 62, 65], [31, 58, 62, 67], [38, 57, 62, 65], [39, 58, 63, 67], [31, 55, 58, 62], [33, 57, 61, 64]],
  tracks: [
    { voice: 'drone', chord: 'root', steps: [0], len: 16, vel: 0.34 },
    { voice: 'pad', chord: 'upper', steps: [0], len: 16, vel: 0.085 },
    { voice: 'heart', steps: [0, 3], vel: 0.6 },
    { voice: 'heart', steps: [8, 11], vel: 0.35, from: 8 },
    { voice: 'breath', steps: [4, 12], vel: 0.05, from: 4 },
    { voice: 'bell', vel: 0.15, bars: [
      { 0: 74 }, { 6: 69, 12: 70 }, { 0: 65 }, {}, { 0: 74, 10: 77 }, { 4: 75 }, { 0: 70, 8: 67 }, { 4: 69 }] },
    { voice: 'viol', vel: 0.1, from: 8, bars: [
      { 0: [62, 12], 12: [64, 4] }, { 0: [65, 10], 10: [64, 6] }, { 0: [62, 16] }, { 0: [58, 8], 8: [60, 8] },
      { 0: [62, 8], 8: [69, 8] }, { 0: [67, 12], 12: [65, 4] }, { 0: [62, 8], 8: [58, 8] }, { 0: [61, 16] }] },
  ],
};

// Hollowhorn: twice the pace, the flat second grinding under everything.
const stag = {
  bpm: 144, bars: 16,
  chords: [[38, 62, 65, 69], [38, 62, 65, 69], [39, 63, 67, 70], [38, 62, 65, 69], [34, 62, 65, 70], [31, 62, 67, 70], [39, 63, 67, 70], [33, 61, 64, 69]],
  tracks: [
    { voice: 'saw', chord: 'riff', steps: [0, 2, 3, 6, 8, 10, 11, 14], riff: [0, 0, 12, 0, 1, 0, 12, 7], len: 1.6, vel: 0.2 },
    { voice: 'choir', chord: 'upper', steps: [0], len: 15, vel: 0.075 },
    { voice: 'drum', steps: [0, 6, 8, 14], vel: 0.8 },
    { voice: 'snare', steps: [4, 12], vel: 0.32 },
    { voice: 'tick', steps: [0, 2, 4, 6, 8, 10, 12, 14], vel: 0.05, from: 4 },
    { voice: 'bell', vel: 0.12, bars: [{ 0: 86 }, {}, { 0: 87 }, {}, { 0: 82 }, {}, { 0: 87, 8: 85 }, { 0: 81 }] },
    { voice: 'viol', vel: 0.11, from: 8, bars: [
      { 0: [74, 12], 12: [77, 4] }, { 0: [76, 6], 6: [74, 10] }, { 0: [75, 16] }, { 0: [74, 8], 8: [69, 8] },
      { 0: [77, 12], 12: [74, 4] }, { 0: [79, 8], 8: [77, 8] }, { 0: [75, 16] }, { 0: [73, 8], 8: [76, 8] }] },
  ],
};

export const SONGS = { gallowwood: compile(gallowwood), stag: compile(stag) };

// Flattens a song into one event list per step.
function compile(song) {
  const steps = Array.from({ length: song.bars * 16 }, () => []);
  for (let bar = 0; bar < song.bars; bar++) {
    const chord = song.chords[bar % song.chords.length];
    for (const t of song.tracks) {
      if (bar < (t.from ?? 0)) continue;
      const add = (s, note, len) => steps[bar * 16 + s].push({ voice: t.voice, note, len, vel: t.vel });
      if (t.bars) {
        for (const [s, n] of Object.entries(t.bars[bar % t.bars.length]))
          Array.isArray(n) ? add(+s, n[0], n[1]) : add(+s, n, 8);
      } else t.steps.forEach((s, i) => {
        if (t.chord === 'upper') chord.slice(1).forEach(n => add(s, n, t.len));
        else if (t.chord === 'riff') add(s, chord[0] + t.riff[i % t.riff.length], t.len);
        else add(s, t.chord ? chord[0] : null, t.len ?? 1);
      });
    }
  }
  return { stepTime: 60 / song.bpm / 4, steps };
}
