// Writes out/kavach-case-study-vo.srt from the same cue table the film burns in.
import fs from 'node:fs';
import { toSrt, VO, VO_TOTAL } from '../src/vo';
fs.mkdirSync('out', { recursive: true });
fs.writeFileSync('out/kavach-case-study-vo.srt', toSrt(), 'utf8');
console.log('srt written;', VO.filter((v) => v.hasAudio).length, 'of', VO.length, 'segments have real audio; total frames', VO_TOTAL);
for (const v of VO) console.log(v.id, v.shot, 'from', v.from, 'dur', v.dur, 'end', v.from + v.dur, v.hasAudio ? '' : '(estimated)');
