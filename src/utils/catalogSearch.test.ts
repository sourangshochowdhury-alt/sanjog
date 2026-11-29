import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORIES } from '../data/categories';
import { VIDEOS } from '../data/videos';
import { getAlternativeVideos, getPopularVideos, searchVideos } from './catalogSearch';

test('catalogue has 18 curated videos with at least 2 entries in every Bengali category', () => {
  assert.ok(VIDEOS.length >= 18, `Expected >= 18 videos, found ${VIDEOS.length}`);
  assert.equal(CATEGORIES.length, 8);

  for (const cat of CATEGORIES) {
    const inCategory = VIDEOS.filter((v) => v.category === cat.id);
    assert.ok(
      inCategory.length >= 2,
      `Expected >= 2 videos for category ${cat.id}, found ${inCategory.length}`,
    );
  }
});

test('every catalogue video has a valid bundled local CC0 MP4 source and attribution', () => {
  const publicDir = path.resolve(import.meta.dirname, '../../public');
  for (const video of VIDEOS) {
    assert.ok(video.videoUrl.startsWith('/videos/'), `Non-local primary URL for ${video.id}`);
    const mp4Path = path.join(publicDir, video.videoUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(mp4Path), `Missing bundled video file ${mp4Path} for ${video.id}`);
    assert.ok(video.fallbackVideoUrls.length >= 1, `Missing fallback URLs for ${video.id}`);
    assert.ok(video.attribution.length > 10, `Missing attribution for ${video.id}`);
    assert.ok(video.license.includes('CC0'), `Expected open CC0 license for ${video.id}`);
  }
});

test('searchVideos finds matching Bengali stories, Rabindra Sangeet, sweets, news, and cooking entries', () => {
  const stories = searchVideos({ category: 'bengali_stories' });
  assert.ok(stories.length >= 3);
  assert.ok(stories.every((v) => v.category === 'bengali_stories'));

  const cooking = searchVideos({ query: 'সরষে মাছ' });
  assert.ok(cooking.length >= 1);
  assert.equal(cooking[0].id, 'cooking-shorshe-maach');

  const pithe = searchVideos({ query: 'পাটিসাপটা' });
  assert.ok(pithe.length >= 1);
  assert.equal(pithe[0].id, 'cooking-patishapta-payesh');

  const kabuliwala = searchVideos({ query: 'kabuliwala' });
  assert.ok(kabuliwala.length >= 1);
  assert.equal(kabuliwala[0].id, 'story-kabuliwala-smriti');

  const banglish = searchVideos({ query: 'rabindra sangeet' });
  assert.ok(banglish.length >= 1);
  assert.equal(banglish[0].category, 'rabindra_sangeet');

  const noMatch = searchVideos({ query: 'মহাকাশযান মঙ্গলগ্রহ xyz123' });
  assert.equal(noMatch.length, 0);
});

test('popular and alternative video helpers return valid non-overlapping videos', () => {
  const popular = getPopularVideos();
  assert.ok(popular.length >= 6);

  const alts = getAlternativeVideos('story-barsha-sandhya', 'bengali_stories');
  assert.equal(alts.length, 3);
  assert.ok(alts.every((v) => v.id !== 'story-barsha-sandhya'));
});
