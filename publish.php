<?php
// Публикация: пересобирает статичные блоки index.html из projects.json.
// Нужно потому, что главная не рендерится из API (иначе затирались бы
// тексты кейсов и 6 отобранных отзывов), — она собирается сборкой.
// Вызов: POST publish.php  (требует активной админ-сессии)

header('Content-Type: application/json; charset=utf-8');
session_start();
if (empty($_SESSION['crofton_admin']) && empty($_SESSION['admin'])) {
  http_response_code(403);
  echo json_encode(['ok' => false, 'error' => 'Нужно войти в админ-панель'], JSON_UNESCAPED_UNICODE);
  exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(['ok' => false, 'error' => 'Только POST'], JSON_UNESCAPED_UNICODE);
  exit;
}

$ROOT = __DIR__;
$DATA = json_decode(@file_get_contents($ROOT . '/projects.json'), true) ?: [];
$PROJECTS = $DATA['projects'] ?? [];
$REVIEWS  = $DATA['testimonials'] ?? [];

function e($s) {
  return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
function img_of($p) {
  foreach (($p['images'] ?? []) as $i) { if ($i) return $i; }
  return '';
}
function cat_short($c) {
  $m = ['Айдентика' => 'Айдентика', 'Логотип' => 'Логотип', 'Веб-сайт' => 'Сайт'];
  return $m[$c] ?? $c;
}
function cat_full($c) {
  $m = ['Айдентика' => 'Айдентика', 'Логотип' => 'Логотип', 'Веб-сайт' => 'Веб-сайт'];
  return $m[$c] ?? ($c ?: 'Веб-сайт');
}

/* ── витрина первого экрана ── */
function build_showcase($P) {
  $items = [];
  foreach ($P as $i => $p) { if (img_of($p)) $items[] = [$p, $i]; }
  $out = '<div class="hs" data-hs>' . "\n            ";
  $sets = [];
  foreach (array_chunk($items, 3) as $n => $chunk) {
    $cards = '';
    foreach ($chunk as $k => $it) {
      list($p, $idx) = $it;
      $big = $k === 0 ? ' hs__card--big' : '';
      $cat = cat_short($p['category'] ?? '');
      $cards .= '<a class="hs__card' . $big . ' project-trigger" data-project="' . $idx . '" tabindex="0" role="button" aria-label="Открыть кейс ' . e($p['title'] ?? '') . '">'
        . '<img src="' . e(img_of($p)) . '" alt="' . e(($p['title'] ?? '') . ' — ' . mb_strtolower($cat)) . '" loading="lazy">'
        . '<span class="hs__cap"><b>' . e($p['title'] ?? '') . '</b><i>' . e($cat) . '</i></span></a>';
    }
    $cls = $n === 0 ? 'hs__set is-current' : 'hs__set';
    $sets[] = '<div class="' . $cls . '" data-hs-set>' . $cards . '</div>';
  }
  return $out . implode("\n            ", $sets) . "\n          </div>";
}

/* ── сетка кейсов ── */
function build_grid($P) {
  $out = [];
  foreach ($P as $i => $p) {
    $cat = cat_full($p['category'] ?? '');
    $out[] = '<article class="case-card reveal visible" data-category="' . e($cat) . '" data-project="' . $i . '" tabindex="0" role="button" aria-label="Открыть кейс ' . e($p['title'] ?? '') . '">
            <div class="case-card__media">
              <img loading="lazy" src="' . e(img_of($p)) . '" alt="' . e($p['title'] ?? '') . '">
              <div class="case-card__meta"><i></i>' . e($cat) . '</div>
              <span class="case-card__open"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg></span>
            </div>
            <h3 class="case-card__title">' . e($p['title'] ?? '') . '</h3>
            <p class="case-card__note">' . e($p['result'] ?? '') . '</p>
            <p class="case-card__task">' . e($p['task'] ?? '') . '</p>
          </article>';
  }
  return '<div class="cases-grid" id="casesGrid">' . "\n          " . implode("\n          ", $out) . "\n        </div>";
}

/* ── отзывы ── */
function build_reviews($R, $limit = 6) {
  $out = [];
  foreach (array_slice($R, 0, $limit) as $i => $t) {
    $who = $t['author'] ?? 'Клиент';
    $text = trim(str_replace("\n", ' ', (string)($t['text'] ?? '')));
    $short = mb_strlen($text) <= 210 ? $text : rtrim(mb_substr($text, 0, 207)) . '…';
    $ava = $t['avatar'] ?? '';
    $avaHtml = $ava
      ? '<img class="rev-card__ava" loading="lazy" src="' . e($ava) . '" alt="' . e($who) . '">'
      : '<span class="rev-card__ava rev-card__ava--text">' . e(mb_substr($who, 0, 1)) . '</span>';
    $out[] = '<article class="rev-card reveal visible" data-review-index="' . $i . '" tabindex="0" role="button" aria-label="Открыть полный отзыв">
          <div class="rev-card__who">
            ' . $avaHtml . '
            <div class="rev-card__id"><strong>' . e($who) . '</strong><span>' . e($t['position'] ?? '') . '</span></div>
          </div>
          <p class="rev-card__text">' . e($short) . '</p>
          <div class="rev-card__more">Читать целиком</div>
        </article>';
  }
  return implode("\n          ", $out);
}

$file = $ROOT . '/index.html';
$html = @file_get_contents($file);
if ($html === false) {
  http_response_code(500);
  echo json_encode(['ok' => false, 'error' => 'index.html не найден'], JSON_UNESCAPED_UNICODE);
  exit;
}

$done = [];
$html = preg_replace_callback('~<div class="hs" data-hs>.*?\n          </div>~s', function() use ($PROJECTS) { return build_showcase($PROJECTS); }, $html, 1, $c1);
$done['showcase'] = $c1;

$html = preg_replace_callback('~<div class="cases-grid" id="casesGrid">.*?\n        </div>~s', function() use ($PROJECTS) { return build_grid($PROJECTS); }, $html, 1, $c2);
$done['cases'] = $c2;

$html = preg_replace_callback('~(<div class="rev-grid">)\s*.*?\s*(</div>\s*<div class="sec-foot")~s', function($m) use ($REVIEWS) {
  return $m[1] . "\n          " . build_reviews($REVIEWS) . "\n        </div>\n        <div class=\"sec-foot\"";
}, $html, 1, $c3);
$done['reviews'] = $c3;

// данные модалки отзывов
$html = preg_replace_callback('~(<script id="reviewsData"[^>]*>)(.*?)(</script>)~s', function($m) use ($REVIEWS) {
  $six = array_slice($REVIEWS, 0, 6);
  return $m[1] . json_encode($six, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . $m[3];
}, $html, 1);

// данные модалки кейсов (было/стало) держим синхронными с projects.json
$cases = array_map(function($p) { return [
  'title' => $p['title'] ?? '', 'category' => $p['category'] ?? '',
  'description' => $p['description'] ?? '', 'task' => $p['task'] ?? '',
  'result' => $p['result'] ?? '', 'images' => $p['images'] ?? [],
]; }, $PROJECTS);
$html = preg_replace_callback('~(<script id="casesData"[^>]*>)(.*?)(</script>)~s', function($m) use ($cases) {
  return $m[1] . json_encode($cases, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . $m[3];
}, $html, 1);

// сбрасываем кэш браузера у стилей и скриптов
$html = preg_replace_callback('~((?:css/blocks\.css|js/blocks\.js|js/main\.js)\?v=)(\d+)~', function($m) {
  return $m[1] . ((int)$m[2] + 1);
}, $html);

if (!@file_put_contents($file, $html, LOCK_EX)) {
  http_response_code(500);
  echo json_encode(['ok' => false, 'error' => 'Не удалось записать index.html (права?)'], JSON_UNESCAPED_UNICODE);
  exit;
}

echo json_encode([
  'ok' => true,
  'projects' => count($PROJECTS),
  'reviews' => min(6, count($REVIEWS)),
  'blocks' => $done,
  'message' => 'Опубликовано: витрина, кейсы и отзывы обновлены на главной',
], JSON_UNESCAPED_UNICODE);
