export type JewelShopItemInfo = {
	payment_items_id: number;
	name: string;
	product_id: string;
	tier: number;
	price: number;
	item_num: number;
	paid_jewel: number;
	free_jewel: number;
	item_id: number;
	limit_num: number;
	buyable_num: number;
	start_time: string;
	end_time: string;
	new_flag: boolean;
	is_visible_end_time: boolean;
};
export type JewelShopGetListResponse = {
	bundle_id: string;
	jewel_shop_item_info: JewelShopItemInfo[];
};
export type ShopCheckPurchaseRequest = {
	product_id: string;
	shop_type: number;
};
export type ShopCheckPurchaseResponse = { receipt: string };
export type JewelShopSetPurchaseRequest = {
	product_id: string;
	shop_type: number;
	receipt: string;
};
export type JewelShopSetPurchaseResponse = {
	result: boolean;
	payment_items_id: number;
	name: string;
	product_id: string;
	tier: number;
	paid_jewel: number;
	free_jewel: number;
	membership_status?: number;
};
