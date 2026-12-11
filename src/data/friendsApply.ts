/**
 * 友链申请区的全部文案与结构。
 *
 * 页面组件（organisms/FriendApply.svelte）不写死任何用户可见文字，只消费这里的内容；
 * 想改措辞、增删步骤或注意事项，改本文件即可，不用碰组件。
 */

export type FriendApplyStepId = "add" | "contact" | "review";

export interface FriendApplyStep {
	/** 组件按此 id 决定是否在该步骤下渲染联系方式区。 */
	id: FriendApplyStepId;
	title: string;
	desc: string;
}

export interface FriendApplyNote {
	/** 加粗的小标题，如「互换原则」。 */
	label: string;
	/** 小标题后面接的说明文字。 */
	text: string;
}

export interface FriendApplyField {
	label: string;
	value: string;
}

export interface FriendApplyContact {
	name: string;
	icon: string;
	/** 有地址时可点击跳转；邮箱这类没有网址的留空字符串。 */
	url: string;
	/** 展示用文本（一般去掉协议头的网址或邮箱地址）。 */
	display: string;
}

export const friendApplyCopy = {
	sectionTitle: "申请友链",

	fieldLabels: {
		name: "站点名称",
		desc: "站点描述",
		url: "站点链接",
		avatar: "头像链接",
	},

	copyLabel: "复制",
	copiedLabel: "已复制",
	contactAria: "打开",

	/**
	 * 想用邮箱的话填在这里，会自动出现在「联系方式」里并支持一键复制。
	 * 留空则不显示邮箱卡片。
	 */
	email: "",

	steps: [
		{
			id: "add",
			title: "添加本站友链",
			desc: "先在您的网站友链页面添加本站信息，左侧四个字段可以直接复制。",
		},
		{
			id: "contact",
			title: "把信息发给我",
			desc: "附上站点名称、站点链接、站点描述和头像地址，通过下面的任一方式发给我。",
		},
		{
			id: "review",
			title: "等待审核",
			desc: "确认信息无误后会尽快添加您的友链。",
		},
	] satisfies FriendApplyStep[],

	contactsTitle: "联系方式",

	notesTitle: "注意事项",
	notes: [
		{
			label: "互换原则",
			text: "请先将本站添加到您的友链页面，确认后会添加您的友链。",
		},
		{
			label: "链接维护",
			text: "友链网站长期无法访问或内容违规，将会被移除。",
		},
		{
			label: "内容要求",
			text: "内容积极向上，不含有任何违法违规内容。",
		},
		{
			label: "站点要求",
			text: "支持 HTTPS，以原创内容为主，能够正常访问且有持续更新。",
		},
	] satisfies FriendApplyNote[],
};