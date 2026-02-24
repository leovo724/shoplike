# LikeShop — `shop` vs `shopapi` Authentication
> Generated: 2026-02-23 | `/Users/quyvo/Documents/workspace/project/likeshop/server`

---

## Quick Comparison

| Aspect | `shop` (Web Panel) | `shopapi` (Mobile/H5 API) |
|---|---|---|
| Auth mechanism | **PHP Session** | **Token in HTTP header** |
| Guard location | Base controller constructor | Middleware (before controller) |
| Credential transport | `PHPSESSID` cookie (automatic) | `token` header (explicit) |
| Auth failure response | HTTP redirect to login page | JSON `{"code": -1, "msg": "..."}` |
| Role-based permissions | ✅ Yes | ❌ No |
| Response format | HTML views + AJAX JSON | Pure JSON always |
| Storage | File system (`runtime/session/`) | `ls_shop_session` DB table + Cache |
| "Remember account" cookie | ✅ Yes | ❌ No |

---

## `shop` — PHP Session Auth

### Key Files
| Purpose | File |
|---|---|
| Login controller | `app/shop/controller/Login.php` |
| Login logic | `app/shop/logic/LoginLogic.php` |
| Auth guard (base class) | `app/common/basics/ShopBase.php` |
| Session config | `config/session.php` |

### Login Flow
1. User POSTs `account` + `password` to `shop/login/login`
2. `LoginLogic::login()` queries `ls_shop_admin JOIN ls_shop`
3. Stores admin info in PHP session:
   ```php
   session('shop_info', $admin_info);
   // $admin_info contains: id, account, name, role_id, shop_id, shop_name
   ```
4. Optionally saves `account` to Cookie if "remember" is checked

### Auth Guard — `ShopBase::initialize()`
Runs automatically in every controller that extends `ShopBase`:
```php
protected function initialize()
{
    $this->initConfig();   // reads session('shop_info') into $this->shop, $this->shop_id etc.
    $this->checkLogin();   // redirects to login page if not authenticated
    $this->checkAuth();    // checks role permissions
}
```

**`checkLogin()` logic:**
```php
protected function checkLogin()
{
    if ($this->shop && !$this->isNotNeedLogin()) return true;          // logged in, normal page ✅
    if ($this->shop && $this->isNotNeedLogin())  $this->redirect(...); // logged in, visiting login page → redirect to index
    if (!$this->shop && $this->isNotNeedLogin()) return true;          // not logged in, public page ✅
    $this->redirect(url('login/login'));                                // not logged in, protected page → redirect
}
```

**Role-based permission check (`checkAuth()`):**
- Admin with `id == 1` → superadmin, skips all permission checks
- Others → checks against `app\shop\server\AuthServer::getRoleNoneAuthUris(role_id)`
- Denied → redirect to error page

### Session Storage
```php
// config/session.php
'type'   => 'file',   // stored on local filesystem: runtime/session/
'expire' => 86400,    // 24 hours (overridable via .env session.expire)
'name'   => 'PHPSESSID',
```

> ⚠️ **Scaling risk:** File sessions are per-server. Running multiple servers behind
> a load balancer will cause random logouts. Switch to Redis for multi-server setups:
> ```php
> 'type'  => 'cache',
> 'store' => 'redis',
> ```

### Logout
```php
session('shop_info', null); // destroys the session key
// then redirect to login/login
```

### Public Routes Pattern
Each controller declares which actions skip auth:
```php
class Login extends ShopBase
{
    public $like_not_need_login = ['login']; // login page is public
}
```

---

## `shopapi` — Token Auth

### Key Files
| Purpose | File |
|---|---|
| Login controller | `app/shopapi/controller/Account.php` |
| Login logic | `app/shopapi/logic/LoginLogic.php` |
| Auth middleware | `app/shopapi/http/middleware/Login.php` |
| Token validator | `app/shopapi/validate/TokenValidate.php` |
| Base class | `app/common/basics/ShopApi.php` |
| Route/middleware config | `app/shopapi/config/route.php` |

### Login Flow
1. Client POSTs `account` + `password` + `client` to `shopapi/account/login`
2. `LoginLogic::accountLogin()` queries `ls_shop_admin JOIN ls_shop`
3. Generates token: `md5($admin_id . $client . time())`
4. Stores to `ls_shop_session` table + Cache:
   ```php
   $data = [
       'shop_id'     => ...,
       'admin_id'    => $admin_id,
       'token'       => $token,
       'client'      => $client,
       'update_time' => time(),
       'expire_time' => time() + Config::get('project.token_expire_time'),
   ];
   Cache::set($token, $admin_info, $ttl);
   ```
5. Returns token in JSON response — client must store it and send on every request

### Auth Guard — Middleware
Registered in `app/shopapi/config/route.php`:
```php
'middleware' => [app\shopapi\http\middleware\Login::class]
```

Flow in `shopapi/http/middleware/Login.php`:
```php
public function handle($request, Closure $next)
{
    $token = $request->header('token');           // 1. read token from HTTP header

    if (empty($token) && $this->isNotNeedLogin()) // 2. public route? skip auth
        return $next($request);

    validate(TokenValidate::class)->check([...]);  // 3. validate token (DB lookup)

    $adminInfo = ShopAdmin::alias('a')
        ->join('shop_session ss', ...)
        ->join('shop s', ...)
        ->where(['ss.token' => $token])
        ->findOrEmpty();

    cache($token, $adminInfo);                     // 4. cache result
    $request->admin_info = $adminInfo;             // 5. inject into request
    return $next($request);                        // 6. pass to controller
}
```

### Token Validation (`TokenValidate.php`)
Two sequential checks:
1. **`valid()`** — looks up `ls_shop_session`, checks it exists and `expire_time > now()`
2. **`admin()`** — looks up `ls_shop_admin`, checks `del=0` and `disable=0`

### No Role-Based Permissions
`ShopApi` base class has **no `checkAuth()` method**. All authenticated shop admins have equal access in `shopapi`.

### Logout
```php
// LoginLogic::logout()
Cache::delete($token);           // remove cache
ShopSession::where([...])->update(['expire_time' => time()]); // expire in DB
```

### Public Routes Pattern
Same pattern as `shop`:
```php
class Account extends ShopApi
{
    public $like_not_need_login = ['login']; // login endpoint is public
}
```

---

## Important: `PHPSESSID` in `shopapi` Requests

When capturing browser traffic, you'll see `PHPSESSID` sent to **both** `/shop/` and
`/shopapi/` from the same browser. This is **NOT** `shopapi` using session auth.

**Why it happens:** Cookies are domain-scoped. The browser sends all domain cookies
with every request automatically — including to `/shopapi/` endpoints.

**What actually authenticates each:**
```
POST /shop/order/lists
  Cookie: PHPSESSID=xxx  ← server reads this ✅
  (no token header)

POST /shopapi/order/lists
  Cookie: PHPSESSID=xxx  ← server IGNORES this ❌
  token: yyy             ← server reads this ✅
```

The global `\think\middleware\SessionInit` (in `app/middleware.php`) initializes a
PHP session for all requests including `shopapi` — which is why the `PHPSESSID`
cookie exists — but `shopapi`'s middleware never calls `session()` for auth.
