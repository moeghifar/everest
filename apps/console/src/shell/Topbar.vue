<script setup lang="ts" vapor>
import { useStore } from "@nanostores/vue";
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { RouterLink } from "vue-router/experimental/vapor";
import { useResource } from "@/api";
import { dateTime } from "@/format";
import { eventIcon, eventTone } from "@/icons";
import { $sidebarCollapsed, openPalette, toggleSidebar } from "@/stores";
import type { Me, Notification } from "@/types";
import Avatar from "@/ui/Avatar.vue";
import Button from "@/ui/Button.vue";
import Icon from "@/ui/Icon.vue";
import Skeleton from "@/ui/Skeleton.vue";
import ThemePicker from "@/ui/ThemePicker.vue";

defineProps<{ navOpen: boolean }>();
defineEmits<{ menu: [] }>();

const collapsed = useStore($sidebarCollapsed);
const route = useRoute();

const crumbs = computed(() => {
  const id = typeof route.params.id === "string" ? route.params.id : null;
  const list: { label: string; to?: string }[] = route.meta.parent ? [route.meta.parent] : [];
  if (id && route.path.endsWith("/edit"))
    list.push({ label: id, to: `/invoices/${id}` }, { label: "Edit" });
  else list.push({ label: id ?? route.meta.title });
  return list;
});

const { state: me } = useResource<Me>("me");
const { state: inbox, reload: reloadInbox } = useResource<Notification[]>("notifications");
const allRead = ref(false);
const unread = computed(() =>
  inbox.value.status === "ready" && !allRead.value
    ? inbox.value.data.filter((n) => n.unread).length
    : 0,
);

const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";

// A menu closes once one of its links has been followed.
watch(
  () => route.fullPath,
  () => {
    for (const menu of document.querySelectorAll<HTMLElement>(".topbar :popover-open")) {
      menu.hidePopover();
    }
  },
);
</script>

<template>
  <header class="topbar">
    <Button
      class="menu-button"
      variant="ghost"
      icon="menu"
      label="Open navigation"
      aria-controls="main-nav"
      :aria-expanded="navOpen"
      @click="$emit('menu')"
    />
    <Button
      class="collapse-button"
      variant="ghost"
      icon="panel"
      :label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'"
      :aria-pressed="collapsed"
      @click="toggleSidebar"
    />

    <nav class="crumbs" aria-label="Breadcrumb">
      <ol>
        <li class="workspace">{{ me.status === "ready" ? me.data.workspace : "Workspace" }}</li>
        <li v-for="(crumb, i) in crumbs" :key="crumb.label">
          <RouterLink v-if="crumb.to" :to="crumb.to">{{ crumb.label }}</RouterLink>
          <span v-else :aria-current="i === crumbs.length - 1 ? 'page' : undefined">{{
            crumb.label
          }}</span>
        </li>
      </ol>
    </nav>

    <button type="button" class="search" aria-haspopup="dialog" @click="openPalette">
      <Icon name="search" />
      <span class="search-text">Search or jump to</span>
      <kbd>{{ shortcut }}</kbd>
    </button>

    <Button variant="ghost" icon="palette" label="Appearance" popovertarget="appearance-menu" />
    <div id="appearance-menu" popover class="popover panel appearance">
      <ThemePicker />
    </div>

    <span class="bell">
      <Button
        variant="ghost"
        icon="bell"
        :label="unread ? `Notifications, ${unread} unread` : 'Notifications'"
        popovertarget="notifications-menu"
      />
      <i v-if="unread" aria-hidden="true" />
    </span>
    <div id="notifications-menu" popover class="popover panel">
      <header>
        <h2>Notifications</h2>
        <Button v-if="unread" variant="ghost" size="sm" @click="allRead = true"
          >Mark all as read</Button
        >
      </header>
      <div v-if="inbox.status === 'loading'" class="pad"><Skeleton :lines="4" /></div>
      <div v-else-if="inbox.status === 'error'" class="pad" role="alert">
        <p>Notifications didn't load.</p>
        <Button size="sm" @click="reloadInbox">Try again</Button>
      </div>
      <p v-else-if="inbox.data.length === 0" class="pad muted">You're all caught up.</p>
      <ul v-else class="notes">
        <li v-for="note in inbox.data" :key="note.id">
          <RouterLink :to="note.to" :class="{ unread: note.unread && !allRead }">
            <span class="note-icon" :class="eventTone[note.kind]"
              ><Icon :name="eventIcon[note.kind] ?? 'bell'" /></span
            >
            <span class="note-text">
              <b>{{ note.title }}</b>
              <span>{{ note.body }}</span>
              <time :datetime="note.at">{{ dateTime(note.at) }}</time>
            </span>
          </RouterLink>
        </li>
      </ul>
    </div>

    <button type="button" class="account" popovertarget="account-menu">
      <Avatar :name="me.status === 'ready' ? me.data.name : 'Account'" size="sm" />
      <span class="visually-hidden">Account menu</span>
    </button>
    <div id="account-menu" popover class="popover panel account-panel">
      <p class="who">
        <b>{{ me.status === "ready" ? me.data.name : "Your account" }}</b>
        <span>{{ me.status === "ready" ? me.data.email : "" }}</span>
      </p>
      <ul class="links">
        <li>
          <RouterLink to="/settings?tab=profile"><Icon name="user" />Profile</RouterLink>
        </li>
        <li>
          <RouterLink to="/settings?tab=notifications"
            ><Icon name="bell" />Notification settings</RouterLink
          >
        </li>
        <li>
          <RouterLink to="/sign-in"><Icon name="logout" />Sign out</RouterLink>
        </li>
      </ul>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  position: sticky;
  inset-block-start: 0;
  z-index: var(--z-sticky);
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-block-size: var(--size-topbar);
  padding-inline: var(--space-4) var(--space-6);
  border-block-end: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-bg) 86%, transparent);
  backdrop-filter: blur(0.75rem);
}

.menu-button {
  display: none;
}

.crumbs {
  flex: 1;
  min-inline-size: 0;
  margin-inline-start: var(--space-2);
}

ol {
  display: flex;
  align-items: center;
  padding: 0;
  list-style: none;
  white-space: nowrap;
}

.crumbs li {
  display: flex;
  flex: none;
  align-items: center;
  min-inline-size: 0;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.crumbs li + li::before {
  content: "/";
  margin-inline: var(--space-2);
  color: var(--color-border);
}

.crumbs a {
  color: inherit;
  text-decoration: none;
}

.crumbs [aria-current] {
  overflow: hidden;
  color: var(--color-text);
  font-weight: 650;
  text-overflow: ellipsis;
}

.search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  inline-size: min(20rem, 30vw);
  min-block-size: var(--size-control);
  margin-inline-end: var(--space-2);
  padding-inline: var(--space-3) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-muted);
  cursor: pointer;
  transition: border-color var(--duration-fast) var(--ease-out);
}

.search:hover {
  border-color: var(--color-text-muted);
}

.search-text {
  flex: 1;
  text-align: start;
}

kbd {
  padding-inline: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-family: var(--font-body);
  font-size: var(--text-xs);
  white-space: nowrap;
}

.bell {
  position: relative;
  display: inline-flex;
}

.bell i {
  position: absolute;
  inset-block-start: var(--space-2);
  inset-inline-end: var(--space-2);
  inline-size: var(--space-2);
  block-size: var(--space-2);
  border: 2px solid var(--color-bg);
  border-radius: var(--radius-full);
  background: var(--color-danger);
  box-sizing: content-box;
  pointer-events: none;
}

.account {
  display: inline-flex;
  margin-inline-start: var(--space-2);
  padding: 0;
  border: 0;
  border-radius: var(--radius-md);
  background: none;
  cursor: pointer;
}

/* The shared .popover class places and animates these; here is only what is inside. */
.panel {
  inline-size: min(23rem, 100vw - 2 * var(--space-4));
  padding: 0;
  font-size: var(--text-sm);
}

.panel.appearance {
  padding: var(--space-4);
}

.panel header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-block-size: calc(var(--size-control) + var(--space-3));
  padding-inline: var(--space-4) var(--space-2);
  border-block-end: 1px solid var(--color-border);
}

.panel h2 {
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 650;
  font-stretch: normal;
  letter-spacing: 0;
}

.pad {
  display: grid;
  justify-items: start;
  gap: var(--space-3);
  padding: var(--space-4);
}

.muted {
  color: var(--color-text-muted);
}

.notes,
.links {
  padding: var(--space-1);
  list-style: none;
}

.notes li,
.links li {
  max-inline-size: none;
}

.notes a {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-3);
  border-radius: var(--radius-md);
  color: inherit;
  text-decoration: none;
}

.note-icon {
  display: grid;
  flex: none;
  place-items: center;
  inline-size: var(--size-control-sm);
  block-size: var(--size-control-sm);
  border-radius: var(--radius-md);
  background: var(--color-surface-raised);
  color: var(--color-text-muted);
}

.note-icon.success {
  background: var(--color-success-soft);
  color: var(--color-success);
}

.note-icon.danger {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.note-icon.warning {
  background: var(--color-warning-soft);
  color: var(--color-warning);
}

.note-icon.info {
  background: var(--color-info-soft);
  color: var(--color-info);
}

.note-text {
  display: grid;
  gap: calc(var(--space-1) / 2);
  color: var(--color-text-muted);
  line-height: 1.4;
}

.note-text b {
  color: var(--color-text);
  font-weight: 550;
}

.unread .note-text b {
  font-weight: 700;
}

.unread .note-text b::after {
  content: "";
  display: inline-block;
  inline-size: var(--space-2);
  block-size: var(--space-2);
  margin-inline-start: var(--space-2);
  border-radius: var(--radius-full);
  background: var(--color-accent);
}

time {
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.account-panel {
  inline-size: min(16rem, 100vw - 2 * var(--space-4));
}

.who {
  display: grid;
  padding: var(--space-3) var(--space-4);
  border-block-end: 1px solid var(--color-border);
}

.who span {
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  text-overflow: ellipsis;
}

.links a {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-block-size: var(--size-control);
  padding-inline: var(--space-3);
  border-radius: var(--radius-md);
  color: inherit;
  text-decoration: none;
}

.links :deep(svg) {
  color: var(--color-text-muted);
}

/* Only the current page gives way when the bar runs out of room. */
.crumbs li:last-child {
  flex: 0 1 auto;
}

.crumbs a:hover {
  color: var(--color-text);
}

.notes a:hover,
.links a:hover {
  background: var(--color-surface-raised);
}

@media (width < 60rem) {
  .topbar {
    padding-inline: var(--space-2) var(--space-4);
  }

  .menu-button {
    display: inline-flex;
  }

  .collapse-button,
  .crumbs .workspace,
  .search-text,
  kbd {
    display: none;
  }

  .crumbs li.workspace + li::before {
    display: none;
  }

  .search {
    inline-size: var(--size-control);
    margin: 0;
    padding: 0;
    justify-content: center;
    border-color: transparent;
    background: none;
  }

  /* No room to hang a panel off its button: pin it under the bar instead. */
  .panel {
    position-area: none;
    inset-block-start: var(--size-topbar);
    inset-inline: var(--space-4);
    inline-size: auto;
  }
}
</style>
