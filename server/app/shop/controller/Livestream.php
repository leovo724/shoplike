<?php
// +----------------------------------------------------------------------
// | Internal session-verification endpoint for the Go livestream backend.
// | Only callable from within the Docker network — protected by a
// | shared secret (X-Livestream-Token header).
// +----------------------------------------------------------------------

namespace app\shop\controller;

use think\Request;

class Livestream
{
    protected $request;

    public function __construct(Request $request)
    {
        $this->request = $request;
    }

    /**
     * Verify that a PHPSESSID belongs to an authenticated shop admin.
     *
     * Called by the Go livestream backend over the internal Docker network.
     * Responds with {"ok":true} on success or {"ok":false,"error":"..."} + 4xx on failure.
     *
     * Security:
     *  - X-Livestream-Token header must match the LIVESTREAM_SECRET env var.
     *  - session_id query param is validated to be alphanumeric only.
     *  - Session data is read directly from the ThinkPHP runtime session file.
     */
    public function verify()
    {
        // --- 1. Validate shared secret ---
        $secret = env('LIVESTREAM_SECRET', '');
        $requestSecret = $this->request->header('X-Livestream-Token', '');

        if (empty($secret) || !hash_equals($secret, $requestSecret)) {
            return json(['ok' => false, 'error' => 'forbidden'], 403);
        }

        // --- 2. Validate session ID (prevent path traversal) ---
        $sessionId = $this->request->get('session_id', '');
        if (empty($sessionId) || !preg_match('/^[a-zA-Z0-9]+$/', $sessionId)) {
            return json(['ok' => false, 'error' => 'invalid session id'], 400);
        }

        // --- 3. Locate the session file ---
        // ThinkPHP 6 stores sessions at <project_root>/runtime/session/sess_<id>
        $sessionFile = app()->getRootPath() . 'runtime' . DIRECTORY_SEPARATOR
            . 'session' . DIRECTORY_SEPARATOR . 'sess_' . $sessionId;

        if (!is_file($sessionFile)) {
            return json(['ok' => false, 'error' => 'session not found'], 401);
        }

        // --- 4. Check TTL via file modification time ---
        $expire = (int)(config('session.expire') ?: 86400);
        if (time() - filemtime($sessionFile) > $expire) {
            return json(['ok' => false, 'error' => 'session expired'], 401);
        }

        // --- 5. Parse session data ---
        // ThinkPHP 6 serialises the full session array with PHP's serialize().
        // Restrict to non-object types to prevent unserialize injection.
        $raw = file_get_contents($sessionFile);
        $sessionData = ($raw !== false)
            ? unserialize($raw, ['allowed_classes' => false])
            : false;

        if (!is_array($sessionData) || empty($sessionData['shop_info'])) {
            return json(['ok' => false, 'error' => 'unauthorized'], 401);
        }

        return json(['ok' => true]);
    }
}
