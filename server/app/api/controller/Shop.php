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
namespace app\api\controller;

use app\common\basics\Api;
use app\common\server\JsonServer;
use think\facade\Validate;
use app\api\logic\ShopLogic;


class Shop extends Api
{
    public $like_not_need_login = ['getShopInfo', 'getShopList','getNearbyShops'];

    /**
     * 店铺信息
     */
    public function getShopInfo()
    {
        if($this->request->isGet()) {
            $shopId = $this->request->get('shop_id', '', 'trim');
            $validate = Validate::rule('shop_id', 'require|integer|gt:0');
            if(!$validate->check(['shop_id'=>$shopId])) {
                return JsonServer::error($validate->getError());
            }
            $data = ShopLogic::getShopInfo($shopId, $this->user_id, input());
            return JsonServer::success('获取店铺信息成功', $data);
        }else{
            return JsonServer::error('请求类型错误');
        }
    }

    /**
     * 店铺列表
     */
    public function getShopList()
    {
        if($this->request->isGet()) {
            $get = $this->request->get();
            $get['page_no'] = $this->page_no;
            $get['page_size'] = $this->page_size;
            $data = ShopLogic::getShopList($get);
            return JsonServer::success('获取店铺列表成功', $data);
        }else{
            return JsonServer::error('请求类型错误');
        }
    }


    /**
     * @notes 附近店铺列表
     * @return \think\response\Json
     * @throws \think\db\exception\DataNotFoundException
     * @throws \think\db\exception\DbException
     * @throws \think\db\exception\ModelNotFoundException
     * @author ljj
     * @date 2022/9/20 4:29 下午
     */
    public function getNearbyShops()
    {
        if($this->request->isGet()) {
            $get = $this->request->get();
            $get['page_no'] = $this->page_no;
            $get['page_size'] = $this->page_size;
            $data = ShopLogic::getNearbyShops($get);
            return JsonServer::success('获取店铺列表成功', $data);
        }else{
            return JsonServer::error('请求类型错误');
        }
    }
}