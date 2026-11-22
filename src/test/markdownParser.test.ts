import * as assert from 'assert';
import { parseMarkdown } from '../markdownParser';

function runTests() {
  console.log('Running markdownParser tests...');

  // Test 1: Basic heading extraction & slug generation
  const md1 = '# Project Title\n\n## Getting Started\n\n### Prerequisites\n\n## Getting Started';
  const res1 = parseMarkdown(md1);
  assert.strictEqual(res1.toc.length, 4, 'Should extract 4 headings');
  assert.strictEqual(res1.toc[0].anchor, 'project-title');
  assert.strictEqual(res1.toc[1].anchor, 'getting-started');
  assert.strictEqual(res1.toc[2].anchor, 'prerequisites');
  assert.strictEqual(res1.toc[3].anchor, 'getting-started-2', 'Duplicate heading should have disambiguated slug');
  console.log('✓ Test 1: Headings & unique slugs passed');

  // Test 2: Runnable code block detection
  const md2 = '```bash\nnpm install express\n```\n\n```python\nprint("hello")\n```';
  const res2 = parseMarkdown(md2);
  assert.strictEqual(res2.commands.length, 1, 'Should extract 1 runnable shell command');
  assert.strictEqual(res2.commands[0].command, 'npm install express');
  assert.strictEqual(res2.commands[0].language, 'bash');
  console.log('✓ Test 2: Runnable code block detection passed');

  // Test 3: Word count and read time
  const sampleWords = new Array(400).fill('word').join(' ');
  const res3 = parseMarkdown(sampleWords);
  assert.strictEqual(res3.wordCount, 400);
  assert.strictEqual(res3.readingTimeMinutes, 2, '400 words at 200 WPM should take 2 minutes');
  console.log('✓ Test 3: Word count and read time calculation passed');

  // Test 4: GitHub alerts processing
  const md4 = '> [!NOTE]\n> This is a note alert.\n\n> [!WARNING]\n> High alert.';
  const res4 = parseMarkdown(md4);
  assert.ok(res4.html.includes('alert-note'), 'Should contain alert-note class');
  assert.ok(res4.html.includes('alert-warning'), 'Should contain alert-warning class');
  console.log('✓ Test 4: GitHub alert formatting passed');

  // Test 5: Link extraction
  const md5 = '[Documentation](https://docs.example.com) and [![Build](https://img.shields.io/badge/build-pass-green)](https://ci.example.com)';
  const res5 = parseMarkdown(md5);
  assert.strictEqual(res5.links.length, 2);
  assert.strictEqual(res5.links[0].url, 'https://docs.example.com');
  assert.strictEqual(res5.links[0].isBadge, false);
  assert.strictEqual(res5.links[1].isBadge, true);
  console.log('✓ Test 5: Link and badge extraction passed');

  console.log('All 5 test suites passed successfully!');
}

runTests();
