<script lang="ts">
import IconButton from "@components/atoms/action/IconButton.svelte";
import Avatar from "@components/atoms/display/Avatar.svelte";
import Icon from "@components/atoms/display/Icon.svelte";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import { showSnackbar } from "@utils/snackbar";
import type {
	FriendApplyContact,
	FriendApplyField,
} from "../../data/friendsApply";
import { friendApplyCopy } from "../../data/friendsApply";

/**
 * 友链页「申请友链」区块：左侧本站信息（可逐项复制）、右侧三步流程（第二步挂联系方式）、
 * 下方整宽注意事项。文案全部来自 src/data/friendsApply.ts。
 *
 * 复制依赖 clipboard，需要客户端水合，页面里用 client:visible 挂载；
 * 未水合时按钮仍在但点了没反应，正文内容照常可读，符合渐进增强。
 */

let {
	name = "",
	bio = "",
	avatar = "",
	fields = [] as FriendApplyField[],
	contacts = [] as FriendApplyContact[],
}: {
	name?: string;
	bio?: string;
	avatar?: string;
	fields?: FriendApplyField[];
	contacts?: FriendApplyContact[];
} = $props();

/** 记住刚刚复制成功的那一项，用来把图标临时换成对勾。 */
let copiedKey = $state("");
let resetTimer: ReturnType<typeof setTimeout> | undefined;

async function copyText(value: string, key: string): Promise<void> {
	try {
		await navigator.clipboard.writeText(value);
		copiedKey = key;
		showSnackbar(i18n(I18nKey.copySuccess));
		if (resetTimer) clearTimeout(resetTimer);
		resetTimer = setTimeout(() => {
			copiedKey = "";
		}, 1600);
	} catch {
		showSnackbar(i18n(I18nKey.copyFailed));
	}
}
</script>

<section class="friend-apply" aria-label={friendApplyCopy.sectionTitle}>
	<div class="friend-apply__grid">
		<div class="friend-apply__panel">
			<div class="friend-apply__identity">
				<Avatar
					src={avatar}
					alt=""
					size={64}
					shape="circle"
					fallback={name.trim()[0] ?? ""}
				/>
				<div class="friend-apply__identity-text">
					<p class="friend-apply__name">{name}</p>
					{#if bio}
						<p class="friend-apply__bio">{bio}</p>
					{/if}
				</div>
			</div>

			<ul class="friend-apply__fields">
				{#each fields as field (field.label)}
					<li class="friend-apply__field">
						<span class="friend-apply__field-text">
							<span class="friend-apply__field-label">{field.label}</span>
							<span class="friend-apply__field-value">{field.value}</span>
						</span>
						<IconButton
							size="xsmall"
							variant="standard"
							label="{friendApplyCopy.copyLabel} {field.label}"
							onclick={() => copyText(field.value, field.label)}
						>
							<Icon
								icon={copiedKey === field.label
									? "material-symbols:check-rounded"
									: "material-symbols:content-copy-outline-rounded"}
							/>
						</IconButton>
					</li>
				{/each}
			</ul>
		</div>

		<div class="friend-apply__panel">
			<header class="friend-apply__head">
				<span class="friend-apply__head-icon" aria-hidden="true">
					<Icon icon="material-symbols:person-add-outline-rounded" />
				</span>
				<h2 class="friend-apply__title">{friendApplyCopy.sectionTitle}</h2>
			</header>

			<ol class="friend-apply__steps">
				{#each friendApplyCopy.steps as step, index (step.id)}
					<li class="friend-apply__step">
						<span class="friend-apply__step-index" aria-hidden="true">
							{index + 1}
						</span>
						<div class="friend-apply__step-body">
							<h3 class="friend-apply__step-title">{step.title}</h3>
							<p class="friend-apply__step-desc">{step.desc}</p>

							{#if step.id === "contact" && contacts.length > 0}
								<div class="friend-apply__contacts">
									<p class="friend-apply__contacts-title">
										{friendApplyCopy.contactsTitle}
									</p>
									<ul class="friend-apply__contact-list">
										{#each contacts as contact (contact.name)}
											<li class="friend-apply__contact">
												{#if contact.url}
													<a
														class="friend-apply__contact-link"
														href={contact.url}
														target="_blank"
														rel="noopener noreferrer"
														title="{friendApplyCopy.contactAria} {contact.name}"
													>
														<span class="friend-apply__contact-icon" aria-hidden="true">
															<Icon icon={contact.icon} />
														</span>
														<span class="friend-apply__contact-text">
															<span class="friend-apply__contact-label">
																{contact.name}
															</span>
															<span class="friend-apply__contact-value">
																{contact.display}
															</span>
														</span>
													</a>
												{:else}
													<span class="friend-apply__contact-link">
														<span class="friend-apply__contact-icon" aria-hidden="true">
															<Icon icon={contact.icon} />
														</span>
														<span class="friend-apply__contact-text">
															<span class="friend-apply__contact-label">
																{contact.name}
															</span>
															<span class="friend-apply__contact-value">
																{contact.display}
															</span>
														</span>
													</span>
												{/if}
												<IconButton
													size="xsmall"
													variant="standard"
													label="{friendApplyCopy.copyLabel} {contact.name}"
													onclick={() =>
														copyText(
															contact.url || contact.display,
															contact.name,
														)}
												>
													<Icon
														icon={copiedKey === contact.name
															? "material-symbols:check-rounded"
															: "material-symbols:content-copy-outline-rounded"}
													/>
												</IconButton>
											</li>
										{/each}
									</ul>
								</div>
							{/if}
						</div>
					</li>
				{/each}
			</ol>
		</div>
	</div>

	<div class="friend-apply__panel friend-apply__notes">
		<header class="friend-apply__head">
			<span class="friend-apply__head-icon" aria-hidden="true">
				<Icon icon="material-symbols:info-outline-rounded" />
			</span>
			<h2 class="friend-apply__title">{friendApplyCopy.notesTitle}</h2>
		</header>

		<ul class="friend-apply__note-list">
			{#each friendApplyCopy.notes as note (note.label)}
				<li class="friend-apply__note">
					<span class="friend-apply__note-dot" aria-hidden="true"></span>
					<p class="friend-apply__note-text">
						<strong class="friend-apply__note-label">{note.label}</strong>
						{note.text}
					</p>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style lang="stylus">
@import "../../styles/breakpoints.styl"

.friend-apply
	display: flex
	flex-direction: column
	gap: var(--m3e-space-4)
	width: 100%

	&__grid
		display: grid
		grid-template-columns: minmax(0, 1fr)
		gap: var(--m3e-space-4)
		align-items: stretch

		@media (min-width: bp-lg)
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr)
			gap: var(--m3e-space-6)

	&__panel
		display: flex
		flex-direction: column
		gap: var(--m3e-space-4)
		box-sizing: border-box
		min-width: 0
		padding: var(--m3e-space-6)
		border: 1px solid var(--outline-variant)
		border-radius: var(--shape-corner-l)
		background: var(--card-bg)
		color: var(--on-surface)

		@media (max-width: bp-sm - 1px)
			padding: var(--m3e-space-4)

	&__identity
		display: flex
		align-items: center
		gap: var(--m3e-space-4)

	&__identity-text
		display: flex
		flex-direction: column
		gap: 0.25rem
		min-width: 0

	&__name
		margin: 0
		font: var(--m3e-type-title-large)
		color: var(--on-surface)

	&__bio
		margin: 0
		font: var(--m3e-type-body-medium)
		color: var(--on-surface-variant)

	&__fields
		display: flex
		flex-direction: column
		gap: var(--m3e-space-2)
		margin: 0
		padding: 0
		list-style: none

	&__field
		display: flex
		align-items: center
		gap: var(--m3e-space-2)
		padding: 0.5rem 0.25rem 0.5rem var(--m3e-space-4)
		border-radius: var(--shape-corner-m)
		background: unquote("color-mix(in oklab, var(--on-surface) 4%, transparent)")

	&__field-text
		display: flex
		flex-direction: column
		gap: 0.125rem
		min-width: 0
		flex: 1

	&__field-label
		font: var(--m3e-type-label-small)
		color: var(--on-surface-variant)

	&__field-value
		font: var(--m3e-type-body-medium)
		color: var(--on-surface)
		word-break: break-all

	&__head
		display: flex
		align-items: center
		gap: var(--m3e-space-3)

	&__head-icon
		display: inline-flex
		align-items: center
		justify-content: center
		flex-shrink: 0
		width: 2.25rem
		height: 2.25rem
		border-radius: var(--shape-corner-full)
		background: unquote("color-mix(in oklab, var(--on-surface) 7%, transparent)")
		color: var(--on-surface-variant)

		> :global(svg)
			width: 1.25rem
			height: 1.25rem

	&__title
		margin: 0
		font: var(--m3e-type-title-large)
		color: var(--on-surface)

	&__steps
		display: flex
		flex-direction: column
		gap: var(--m3e-space-5)
		margin: 0
		padding: 0
		list-style: none

	&__step
		position: relative
		display: flex
		align-items: flex-start
		gap: var(--m3e-space-3)

		&:not(:last-child)::after
			content: ""
			position: absolute
			left: 0.875rem
			top: 2rem
			bottom: -1.125rem
			width: 1px
			transform: translateX(-0.5px)
			background: var(--outline-variant)

	&__step-index
		display: inline-flex
		align-items: center
		justify-content: center
		flex-shrink: 0
		width: 1.75rem
		height: 1.75rem
		border-radius: var(--shape-corner-full)
		background: var(--primary)
		color: var(--on-primary)
		font: var(--m3e-type-label-large)

	&__step-body
		display: flex
		flex-direction: column
		gap: 0.25rem
		min-width: 0
		padding-top: 0.125rem

	&__step-title
		margin: 0
		font: var(--m3e-type-title-small)
		color: var(--on-surface)

	&__step-desc
		margin: 0
		font: var(--m3e-type-body-small)
		color: var(--on-surface-variant)

	&__contacts
		display: flex
		flex-direction: column
		gap: var(--m3e-space-2)
		margin-top: var(--m3e-space-3)

	&__contacts-title
		margin: 0
		font: var(--m3e-type-label-small)
		color: var(--on-surface-variant)

	&__contact-list
		display: flex
		flex-direction: column
		gap: var(--m3e-space-2)
		margin: 0
		padding: 0
		list-style: none

	&__contact
		display: flex
		align-items: center
		gap: var(--m3e-space-1)
		min-width: 0
		padding: 0.375rem 0.25rem 0.375rem var(--m3e-space-4)
		border-radius: var(--shape-corner-m)
		background: unquote("color-mix(in oklab, var(--on-surface) 4%, transparent)")

	&__contact-link
		display: flex
		align-items: center
		gap: var(--m3e-space-3)
		flex: 1
		min-width: 0
		color: var(--on-surface)
		text-decoration: none
		border-radius: var(--shape-corner-s)

		&:hover
			text-decoration: none

	&__contact-icon
		display: inline-flex
		flex-shrink: 0
		color: var(--on-surface-variant)

		> :global(svg)
			width: 1.125rem
			height: 1.125rem

	&__contact-text
		display: flex
		flex-direction: column
		gap: 0.125rem
		min-width: 0

	&__contact-label
		font: var(--m3e-type-label-small)
		color: var(--on-surface-variant)

	&__contact-value
		font: var(--m3e-type-body-medium)
		color: var(--on-surface)
		overflow: hidden
		text-overflow: ellipsis
		white-space: nowrap

	&__notes
		gap: var(--m3e-space-4)

	&__note-list
		display: flex
		flex-direction: column
		gap: var(--m3e-space-3)
		margin: 0
		padding: 0
		list-style: none

	&__note
		display: flex
		align-items: flex-start
		gap: var(--m3e-space-3)

	&__note-dot
		flex-shrink: 0
		width: 0.3125rem
		height: 0.3125rem
		margin-top: 0.55rem
		border-radius: var(--shape-corner-full)
		background: var(--on-surface-variant)

	&__note-text
		margin: 0
		font: var(--m3e-type-body-medium)
		color: var(--on-surface-variant)

	&__note-label
		font: var(--m3e-type-title-small)
		color: var(--on-surface)
		margin-right: var(--m3e-space-2)
</style>