// Reviewed summaries use the merged PRs' own verification notes, including benchmark scope.
const reviewed = new Map([
  ['stablyai/orca#78611', '提高状态栏用量条的可读性，深色主题对比度从 2.26∶1 提升至 5.17∶1，浅色主题从 1.72∶1 提升至 3.49∶1。'],
  ['cherryhq/cherry-studio#29803', '复用旧版 MCP 服务的协议识别结果，在 56 个模拟服务的重复预热测试中，子进程启动次数从 112 次减至 56 次，耗时中位数缩短 48.1%。'],
  ['cherryhq/cherry-studio#29788', '调度器有空位就预热下一个 MCP 服务，在并发上限同为 3 的模拟测试中，12 个任务的总耗时中位数从 502 毫秒降至 281 毫秒。'],
  ['cherryhq/cherry-studio#29967', '让用户在模型生成回复期间就能看到最新的上下文占用率，无需等整条回复结束。'],
  ['cherryhq/cherry-studio#29789', '修复了搜索不到 MCP 服务时按回车误开设置并丢失草稿的问题，关闭搜索面板也会保留输入内容。'],
]);

const highlights = new Map([
  ['stablyai/orca#78611', '提高状态栏用量条的可读性'],
  ['cherryhq/cherry-studio#29803', '耗时中位数缩短 48.1%'],
  ['cherryhq/cherry-studio#29788', '从 502 毫秒降至 281 毫秒'],
  ['cherryhq/cherry-studio#29967', '生成回复期间就能看到最新的上下文占用率'],
  ['cherryhq/cherry-studio#29789', '按回车误开设置并丢失草稿'],
]);

export function highlight(repo, pr) {
  return highlights.get(`${repo.toLowerCase()}#${pr.number}`);
}

const firstSentence = new Intl.Segmenter('en', { granularity: 'sentence' });

// Use a short outcome from the public PR, never test logs, task lists or template instructions.
export function outcome(body) {
  if (typeof body !== 'string') return '';
  const text = body.slice(0, 12000).replace(/\r/g, '')
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/```[\s\S]*?(?:```|$)/g, '');
  let section = 'intro';
  const options = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim().replace(/^[-*+]\s+/, '').replace(/\*\*|`/g, '');
    if (!line) continue;
    if (line.startsWith('#')) {
      section = line.replace(/^#+\s*/, '').replace(/:$/, '').trim().toLowerCase();
      continue;
    }
    const after = /^(after this pr|after|result|user impact|修复后|改动后)\s*[:：]\s*/i;
    if (/^(tests?|verification|benchmark|checklist|security|测试|验证)$/.test(section)) continue;
    const priority = after.test(line) ? 0 :
      /^(user impact|impact|after|result|修复后|改动后)$/.test(section) ? 1 :
      /^(summary|what this pr does|what changed|changes|overview|改动说明|摘要)$/.test(section) ? 2 :
      section === 'intro' ? 3 : 4;
    if (priority > 3 || /^(before\b|fixes\s+#|closes\b|related\b|please\b|describe\b|summarize\b|todo\b|n\/a\b|问题描述|修复前)/i.test(line)) continue;
    const clean = line.replace(after, '').replace(/^(summary|what changed)\s*:\s*/i, '').trim();
    if (/^(please|describe|summarize|replace|explain|todo|tbd|n\/a|before|previously)\b/i.test(clean)) continue;
    if (/[<>{}|\[\]@]|https?:|www\.|(?:password|secret|api[_ -]?key)\b/i.test(clean)) continue;
    if (priority === 3 && !/^(this (pr|change|patch) |fix(ed|es)? |add(s|ed)? |prevent(s|ed)? |修复|解决|新增|优化)/i.test(clean)) continue;
    const sentence = firstSentence.segment(clean)[Symbol.iterator]().next().value?.segment.trim();
    if (!sentence || sentence.length < 12 || sentence.length > 200 || /[?:：？]$/.test(sentence)) continue;
    options.push({ priority, sentence });
  }
  return options.sort((a, b) => a.priority - b.priority)[0]?.sentence || '';
}

export function impact(repo, pr) {
  const checked = reviewed.get(`${repo.toLowerCase()}#${pr.number}`);
  if (checked) return checked;
  const subject = pr.title.replace(/^[a-z]+(?:\([^)]*\))?!?:\s+/i, '').trim() || pr.title;
  const text = pr.outcome || firstSentence.segment(subject)[Symbol.iterator]().next().value?.segment.trim() || subject;
  const verbs = { add: 'Added', fix: 'Fixed', prevent: 'Prevented', avoid: 'Avoided',
    improve: 'Improved', reduce: 'Reduced', stop: 'Stopped', show: 'Showed', support: 'Supported',
    keep: 'Kept', remove: 'Removed', handle: 'Handled', allow: 'Allowed', update: 'Updated',
    preserve: 'Preserved', enable: 'Enabled', restore: 'Restored', make: 'Made' };
  const sentence = pr.outcome || text.replace(/^[a-z]+(?= )/i, word => Object.hasOwn(verbs, word.toLowerCase())
    ? verbs[word.toLowerCase()] : word[0].toUpperCase() + word.slice(1));
  if (/[.!?。！？]$/.test(sentence)) return sentence;
  return sentence + (/\p{Script=Han}/u.test(sentence) ? '。' : '.');
}
