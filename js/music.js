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

// The Sunken Bastion: an organ under water, E minor, marching very slowly.
const bastion = {
  bpm: 86, bars: 16,
  chords: [[40, 59, 64, 67], [40, 60, 64, 69], [36, 60, 64, 67], [35, 59, 63, 66], [40, 59, 64, 67], [41, 60, 65, 69], [33, 60, 64, 69], [35, 59, 63, 69]],
  tracks: [
    { voice: 'drone', chord: 'root', steps: [0], len: 16, vel: 0.28 },
    { voice: 'organ', chord: 'upper', steps: [0], len: 15, vel: 0.07 },
    { voice: 'drum', steps: [0, 10], vel: 0.45 },
    { voice: 'anvil', steps: [8], vel: 0.09, from: 4 },
    { voice: 'drip', vel: 0.09, bars: [{ 3: 88 }, { 7: 83, 13: 91 }, { 2: 84 }, { 11: 90 }] },
    { voice: 'organ', vel: 0.085, from: 8, bars: [
      { 0: [71, 6], 6: [72, 2], 8: [71, 4], 12: [67, 4] }, { 0: [69, 12], 12: [71, 4] }, { 0: [72, 8], 8: [71, 4], 12: [67, 4] }, { 0: [66, 16] },
      { 0: [71, 6], 6: [74, 2], 8: [76, 8] }, { 0: [77, 12], 12: [76, 4] }, { 0: [72, 8], 8: [69, 8] }, { 0: [71, 8], 8: [75, 8] }] },
  ],
};

// Grauwacht: stone fists on every beat.
const sentinel = {
  bpm: 126, bars: 16,
  chords: [[40, 64, 67, 71], [40, 64, 67, 71], [41, 65, 69, 72], [40, 64, 67, 71], [36, 64, 67, 72], [38, 62, 66, 69], [41, 65, 69, 72], [35, 63, 66, 71]],
  tracks: [
    { voice: 'saw', chord: 'riff', steps: [0, 3, 4, 6, 8, 11, 12, 14], riff: [0, 0, 7, 0, 1, 0, 12, 10], len: 2, vel: 0.19 },
    { voice: 'organ', chord: 'upper', steps: [0, 8], len: 7, vel: 0.075 },
    { voice: 'drum', steps: [0, 4, 8, 11, 12], vel: 0.75 },
    { voice: 'anvil', steps: [4, 12], vel: 0.2 },
    { voice: 'snare', steps: [4, 12, 15], vel: 0.24, from: 4 },
    { voice: 'choir', vel: 0.1, from: 8, bars: [
      { 0: [76, 8], 8: [79, 8] }, { 0: [78, 6], 6: [76, 10] }, { 0: [77, 16] }, { 0: [76, 8], 8: [71, 8] },
      { 0: [79, 12], 12: [76, 4] }, { 0: [78, 8], 8: [74, 8] }, { 0: [77, 8], 8: [81, 8] }, { 0: [75, 16] }] },
  ],
};

// The Weeping Sky: C minor, restless arpeggio like rain on slate.
const ARP = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 3, 2];
const arpBar = (c, up = 12) => Object.fromEntries(ARP.map((i, s) => [s, [c[1 + i % 3] + (i > 2 ? up * 2 : up), 1]]));
const SKY = [[36, 60, 63, 67], [36, 60, 63, 67], [32, 60, 63, 68], [32, 59, 62, 68], [41, 60, 65, 68], [36, 60, 63, 67], [37, 61, 65, 68], [31, 59, 62, 67]];
const skySong = {
  bpm: 104, bars: 16,
  chords: SKY,
  tracks: [
    { voice: 'drone', chord: 'root', steps: [0], len: 16, vel: 0.26 },
    { voice: 'pluck', vel: 0.075, bars: SKY.map(c => arpBar(c)) },
    { voice: 'pad', chord: 'upper', steps: [0], len: 16, vel: 0.06, from: 4 },
    { voice: 'drum', steps: [0, 6, 10], vel: 0.5, from: 4 },
    { voice: 'breath', steps: [0, 8], vel: 0.07 },
    { voice: 'choir', vel: 0.085, from: 8, bars: [
      { 0: [72, 12], 12: [74, 4] }, { 0: [75, 16] }, { 0: [72, 8], 8: [68, 8] }, { 0: [71, 16] },
      { 0: [72, 8], 8: [77, 8] }, { 0: [75, 12], 12: [74, 4] }, { 0: [73, 16] }, { 0: [71, 8], 8: [74, 8] }] },
  ],
};

// Windsbraut: the fastest piece, triplet gallop against the storm.
const matriarch = {
  bpm: 156, bars: 16,
  chords: [[36, 63, 67, 72], [36, 63, 67, 72], [32, 63, 68, 72], [31, 62, 67, 71], [41, 65, 68, 72], [37, 65, 68, 73], [36, 63, 67, 72], [31, 62, 65, 71]],
  tracks: [
    { voice: 'saw', chord: 'riff', steps: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15], riff: [0, 0, 0, 12, 0, 0, 7, 0, 0, 8, 7, 3], len: 1.1, vel: 0.18 },
    { voice: 'choir', chord: 'upper', steps: [0], len: 15, vel: 0.07 },
    { voice: 'drum', steps: [0, 3, 6, 8, 11, 14], vel: 0.7 },
    { voice: 'snare', steps: [4, 12], vel: 0.3 },
    { voice: 'tick', steps: [2, 6, 10, 14], vel: 0.06 },
    { voice: 'viol', vel: 0.12, from: 4, bars: [
      { 0: [84, 4], 4: [82, 4], 8: [80, 4], 12: [79, 4] }, { 0: [75, 16] }, { 0: [80, 8], 8: [84, 8] }, { 0: [83, 16] },
      { 0: [84, 6], 6: [80, 6], 12: [77, 4] }, { 0: [85, 12], 12: [84, 4] }, { 0: [79, 8], 8: [75, 8] }, { 0: [74, 8], 8: [77, 8] }] },
  ],
};

// The finale shares one melody (A, F, E, D): bells in the quiet, choir in the
// fight, and at last in a major key.
const LAST = [[38, 57, 62, 65], [34, 58, 62, 65], [31, 58, 62, 67], [33, 57, 61, 64]];
const quiet = {
  bpm: 56, bars: 8, chords: LAST,
  tracks: [
    { voice: 'drone', chord: 'root', steps: [0], len: 16, vel: 0.3 },
    { voice: 'breath', steps: [0, 8], vel: 0.07 },
    { voice: 'bell', vel: 0.13, bars: [{ 0: 81, 8: 77 }, { 0: 76, 4: 74 }, { 0: 79, 8: 74 }, { 0: 73 }] },
    { voice: 'pad', chord: 'upper', steps: [0], len: 16, vel: 0.05, from: 4 },
  ],
};
const RIDE = [[38, 62, 65, 69], [38, 62, 65, 69], [34, 62, 65, 70], [33, 61, 64, 69], [31, 62, 67, 70], [38, 62, 65, 69], [39, 63, 67, 70], [33, 61, 64, 69]];
const RIDE_TUNE = [{ 0: [81, 8], 8: [77, 8] }, { 0: [76, 4], 4: [74, 12] }, { 0: [77, 8], 8: [74, 8] }, { 0: [73, 12], 12: [76, 4] },
  { 0: [79, 8], 8: [82, 8] }, { 0: [81, 12], 12: [77, 4] }, { 0: [79, 8], 8: [75, 8] }, { 0: [76, 8], 8: [73, 8] }];
const oath = {
  bpm: 132, bars: 16, chords: RIDE,
  tracks: [
    { voice: 'saw', chord: 'riff', steps: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], riff: [0, 0, 0, 7, 0, 12, 0, 0, 8, 7], len: 1.3, vel: 0.18 },
    { voice: 'organ', chord: 'upper', steps: [0], len: 15, vel: 0.045 },
    { voice: 'drum', steps: [0, 3, 8, 11], vel: 0.75 },
    { voice: 'snare', steps: [4, 12, 15], vel: 0.28 },
    { voice: 'bell', vel: 0.1, bars: [{ 0: 62 }, {}, { 0: 58 }, {}, { 0: 55 }, {}, { 0: 63 }, { 0: 57 }] },
    { voice: 'choir', vel: 0.1, from: 4, bars: RIDE_TUNE },
  ],
};
const oath3 = {
  bpm: 164, bars: 16, chords: RIDE,
  tracks: [
    { voice: 'saw', chord: 'riff', steps: [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14], riff: [0, 0, 12, 0, 0, 13, 0, 0, 12, 0, 7, 8], len: 1, vel: 0.18 },
    { voice: 'drum', steps: [0, 2, 6, 8, 10, 14], vel: 0.75 },
    { voice: 'snare', steps: [4, 12], vel: 0.34 },
    { voice: 'anvil', steps: [0, 8], vel: 0.1 },
    { voice: 'tick', steps: [0, 2, 4, 6, 8, 10, 12, 14], vel: 0.05 },
    { voice: 'choir', chord: 'upper', steps: [0], len: 15, vel: 0.06 },
    { voice: 'viol', vel: 0.13, bars: RIDE_TUNE },
  ],
};
const endingSong = {
  bpm: 60, bars: 16,
  chords: [[38, 57, 62, 66], [35, 59, 62, 66], [31, 59, 62, 67], [33, 57, 61, 64]],
  tracks: [
    { voice: 'drone', chord: 'root', steps: [0], len: 16, vel: 0.22 },
    { voice: 'pad', chord: 'upper', steps: [0], len: 16, vel: 0.07 },
    { voice: 'bell', vel: 0.12, bars: [{ 0: 81, 8: 78 }, { 0: 76, 4: 74 }, { 0: 79, 8: 74 }, { 0: 73, 8: 76 }] },
    { voice: 'viol', vel: 0.09, from: 8, bars: [{ 0: [69, 8], 8: [66, 8] }, { 0: [64, 4], 4: [62, 12] }, { 0: [67, 8], 8: [71, 8] }, { 0: [69, 16] }] },
  ],
};

export const SONGS = {
  quiet: compile(quiet), oath: compile(oath), oath3: compile(oath3), ending: compile(endingSong),
  sky: compile(skySong), matriarch: compile(matriarch),
  bastion: compile(bastion), sentinel: compile(sentinel), gallowwood: compile(gallowwood), stag: compile(stag) };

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
