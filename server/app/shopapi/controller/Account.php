<?php
// +----------------------------------------------------------------------
// | likeshop开源商城系统
// +----------------------------------------------------------------------
// | 欢迎阅读学习系统程序代码，建议反馈是我们前进的动力
// | gitee下载：https://gitee.com/likeshop_gitee
// | github下载：https://github.com/likeshop-github
// | 访问官网：https://www.likeshop.cn
// | 访问社区：https://home.likeshop.cn
// | 访问手册：http://doc.likeshop.cn
// | 微信公众号：likeshop技术社区
// | likeshop系列产品在gitee、github等公开渠道开源版本可免费商用，未经许可不能去除前后端官方版权标识
// |  likeshop系列产品收费版本务必购买商业授权，购买去版权授权后，方可去除前后端官方版权标识
// | 禁止对系统程序代码以任何目的，任何形式的再发布
// | likeshop团队版权所有并拥有最终解释权
// +----------------------------------------------------------------------
// | author: likeshop.cn.team
// +----------------------------------------------------------------------

namespace app\shopapi\controller;

use app\common\basics\ShopApi;
use app\shopapi\logic\LoginLogic;
use app\common\server\JsonServer;
use app\shopapi\validate\LoginValidate;

/**
 * 商家移动端账号登录
 * Class Account
 * @package app\shopapi\controller
 */
class Account extends ShopApi
{

    public $like_not_need_login = ['login'];


    /**
     * @notes 账号密码登录
     * @return \think\response\Json
     * @author 段誉
     * @date 2021/11/9 16:21
     */
    public function login()
    {
        $post = $this->request->post();
        (new LoginValidate())->goCheck();
        $result = LoginLogic::accountLogin($post);
        return JsonServer::success('登录成功', $result);
    }



    /**
     * @notes 退出登录
     * @return \think\response\Json
     * @author 段誉
     * @date 2021/11/9 15:49
     */
    public function logout()
    {
        LoginLogic::logout($this->admin_id, $this->client);
        return JsonServer::success();
    }


}