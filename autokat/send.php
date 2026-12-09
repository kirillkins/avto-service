<?php
/**
 * Автокат — обработчик заявок с сайта.
 * Отправляет заявку в Telegram и/или на e-mail.
 * Заполните хотя бы один способ доставки ниже.
 */
declare(strict_types=1);

// ===================== НАСТРОЙКИ =====================
const TG_BOT_TOKEN = '';   // токен бота от @BotFather, например '123456:ABC-DEF...'
const TG_CHAT_ID   = '';   // id чата/группы, куда слать заявки, например '-1001234567890'
const MAIL_TO      = '';   // e-mail для заявок, например 'zayavki@autokat.ru'
const MAIL_FROM    = '';   // адрес отправителя на вашем домене, например 'no-reply@autokat.ru'
// =====================================================

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function respond(bool $ok, string $error = '', int $code = 200): void
{
    http_response_code($code);
    echo json_encode(['ok' => $ok, 'error' => $error], JSON_UNESCAPED_UNICODE);
    exit;
}

function field(string $key, int $max = 300): string
{
    $v = isset($_POST[$key]) && is_string($_POST[$key]) ? $_POST[$key] : '';
    $v = trim(strip_tags($v));
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
    if (function_exists('mb_substr')) return mb_substr($v, 0, $max, 'UTF-8');
    return preg_match('/^.{0,' . $max . '}/us', $v, $match) ? $match[0] : ''; 
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(false, 'method_not_allowed', 405);
}

// Honeypot: never report delivery for a rejected submission.
if (field('website') !== '') respond(false, 'rejected', 422);

// --- простое ограничение частоты: не чаще 1 заявки в 30 секунд с одного IP
$ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
$lockFile = sys_get_temp_dir() . '/autokat_' . md5($ip);
if (is_file($lockFile) && (time() - (int)@filemtime($lockFile)) < 30) {
    respond(false, 'too_many_requests', 429);
}

// --- валидация
$phoneDigits = preg_replace('/\D/', '', field('phone', 30)) ?? '';
if (strlen($phoneDigits) !== 11) respond(false, 'bad_phone', 422);
if (field('agree', 5) !== '1') respond(false, 'no_consent', 422);

$phone = sprintf('+%s (%s) %s-%s-%s',
    substr($phoneDigits, 0, 1), substr($phoneDigits, 1, 3), substr($phoneDigits, 4, 3),
    substr($phoneDigits, 7, 2), substr($phoneDigits, 9, 2));

$data = [
    'Имя'          => field('name', 60),
    'Телефон'      => $phone,
    'Авто'         => field('car', 80),
    'Услуга'       => field('service', 200),
    'Дата'         => field('date', 20),
    'Время'        => field('time', 20),
    'Комментарий'  => field('comment', 1000),
    'Источник'     => field('source', 200),
];

$lines = ["🔧 Новая заявка с сайта «Автокат»", ''];
foreach ($data as $label => $value) {
    if ($value !== '') $lines[] = $label . ': ' . $value;
}
$lines[] = '';
$lines[] = 'Время заявки: ' . date('d.m.Y H:i');
$text = implode("\n", $lines);

$sent = false;

// --- Telegram
if (TG_BOT_TOKEN !== '' && TG_CHAT_ID !== '') {
    $url = 'https://api.telegram.org/bot' . TG_BOT_TOKEN . '/sendMessage';
    $payload = http_build_query(['chat_id' => TG_CHAT_ID, 'text' => $text, 'disable_web_page_preview' => 'true']);
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true, CURLOPT_POSTFIELDS => $payload,
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10,
        ]);
        $res = curl_exec($ch);
        $codeTg = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
    } else {
        $ctx = stream_context_create(['http' => [
            'method' => 'POST', 'timeout' => 10,
            'header' => "Content-Type: application/x-www-form-urlencoded\r\n",
            'content' => $payload,
        ]]);
        $res = @file_get_contents($url, false, $ctx);
        $codeTg = $res !== false ? 200 : 0;
    }
    if ($res !== false && $codeTg === 200 && (json_decode($res, true)['ok'] ?? false) === true) $sent = true;
}

// --- E-mail
if (MAIL_TO !== '') {
    $subject = '=?UTF-8?B?' . base64_encode('Заявка с сайта «Автокат»: ' . $phone) . '?=';
    $headers = "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n";
    if (MAIL_FROM !== '') $headers .= 'From: ' . MAIL_FROM . "\r\n";
    if (@mail(MAIL_TO, $subject, $text, $headers)) $sent = true;
}

if (!$sent) {
    // ни один канал не настроен или не сработал — сайт предложит отправить заявку в WhatsApp
    respond(false, 'not_delivered', 500);
}

@touch($lockFile);
respond(true);
