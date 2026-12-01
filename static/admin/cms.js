/* Customisations for Sveltia CMS at /admin. Loaded right after the CMS script.
 * - live preview of the real site for every collection and file
 * - "framing" field: focal point + zoom for photos
 * - branded loading screen
 * - "Manage team" button in the top bar
 */
(function () {
	'use strict';

	var CMS = window.CMS;
	if (!CMS) return;
	var React = CMS.React;
	var h = React.createElement;

	/* ------------------------------------------------------------------------------------------
	 * Helpers
	 * ---------------------------------------------------------------------------------------- */

	function isPlainObject(v) {
		return v !== null && typeof v === 'object' && !Array.isArray(v);
	}

	/** Resolve a stored image path to a URL the browser can show (new uploads are blob: URLs). */
	function assetUrl(path, getAsset) {
		if (!path || typeof path !== 'string') return Promise.resolve('');
		if (!getAsset) return Promise.resolve(path);
		return Promise.resolve()
			.then(function () {
				return getAsset(path);
			})
			.then(function (asset) {
				var url = asset && asset.url;
				return typeof url === 'string' && url ? url : path;
			})
			.catch(function () {
				return path;
			});
	}

	/** Swap upload paths in a draft for asset URLs, so unsaved uploads show in the preview. */
	function swapAssets(value, getAsset) {
		if (typeof value === 'string') {
			return value.indexOf('/images/uploads/') === 0 ? assetUrl(value, getAsset) : Promise.resolve(value);
		}
		if (Array.isArray(value)) {
			return Promise.all(
				value.map(function (v) {
					return swapAssets(v, getAsset);
				})
			);
		}
		if (isPlainObject(value)) {
			var keys = Object.keys(value);
			return Promise.all(
				keys.map(function (k) {
					return swapAssets(value[k], getAsset);
				})
			).then(function (vals) {
				var out = {};
				keys.forEach(function (k, i) {
					out[k] = vals[i];
				});
				return out;
			});
		}
		return Promise.resolve(value);
	}

	function cmsTheme() {
		var t = document.documentElement.getAttribute('data-theme');
		if (t === 'dark' || t === 'light') return t;
		return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
	}

	function toJS(map) {
		return map && typeof map.toJS === 'function' ? map.toJS() : map || {};
	}

	/* ------------------------------------------------------------------------------------------
	 * Live preview: an iframe of /admin/preview/<key> that receives the unsaved draft.
	 * Keep PREVIEW_NAMES in sync with PREVIEW_KEYS in src/lib/content.svelte.ts.
	 * ---------------------------------------------------------------------------------------- */

	var PREVIEW_NAMES = ['projects', 'services', 'skills', 'home', 'cv', 'not-found', 'site'];

	function makePreview(key) {
		return function SitePreview(props) {
			var frame = React.useRef(null);
			var ready = React.useRef(false);
			var latest = React.useRef(props);
			latest.current = props;

			var send = React.useCallback(function () {
				var p = latest.current;
				var win = frame.current && frame.current.contentWindow;
				if (!ready.current || !win) return;
				var data = toJS(p.entry.get('data'));
				swapAssets(data, p.getAsset).then(function (swapped) {
					win.postMessage(
						{ type: 'smw-preview-draft', slug: p.entry.get('slug') || '', data: swapped, theme: cmsTheme() },
						location.origin
					);
				});
			}, []);

			React.useEffect(function () {
				function onMessage(e) {
					if (e.origin !== location.origin || !e.data || e.data.type !== 'smw-preview-ready') return;
					if (!frame.current || e.source !== frame.current.contentWindow) return;
					ready.current = true;
					send();
				}
				var wins = [window];
				if (props.window && props.window !== window) wins.push(props.window);
				wins.forEach(function (w) {
					w.addEventListener('message', onMessage);
				});
				// Follow the CMS's light/dark switch.
				var observer = new MutationObserver(send);
				observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
				return function () {
					wins.forEach(function (w) {
						w.removeEventListener('message', onMessage);
					});
					observer.disconnect();
				};
			}, []);

			// Re-send on every change to the draft.
			React.useEffect(send, [props.entry]);

			return h('iframe', {
				ref: frame,
				src: '/admin/preview/' + key,
				title: 'Live preview',
				style: { border: 0, width: '100%', height: '100vh', display: 'block', background: '#f5f5f5' }
			});
		};
	}

	PREVIEW_NAMES.forEach(function (name) {
		CMS.registerPreviewTemplate(name, makePreview(name));
	});

	/* ------------------------------------------------------------------------------------------
	 * Photo framing field (widget: framing). `photoFraming` frames the sibling field `photo`.
	 * Value: "zoom x y", e.g. "150 40 20". The uploaded file itself is never changed.
	 * ---------------------------------------------------------------------------------------- */

	function parseFraming(value) {
		var parts = String(value || '').trim().split(/\s+/).map(Number);
		function clamp(n, lo, hi, d) {
			return isFinite(n) && String(value || '').trim() ? Math.min(hi, Math.max(lo, n)) : d;
		}
		return { zoom: clamp(parts[0], 100, 300, 100), x: clamp(parts[1], 0, 100, 50), y: clamp(parts[2], 0, 100, 50) };
	}

	function formatFraming(f) {
		return Math.round(f.zoom) + ' ' + Math.round(f.x) + ' ' + Math.round(f.y);
	}

	/** Find a field's value anywhere in the entry (fields may sit inside collapsible groups). */
	function findValue(obj, key) {
		if (!isPlainObject(obj)) return undefined;
		if (Object.prototype.hasOwnProperty.call(obj, key)) return obj[key];
		for (var k in obj) {
			var found = findValue(obj[k], key);
			if (found !== undefined) return found;
		}
		return undefined;
	}

	function FramingControl(props) {
		var name = props.field.get('name');
		var imageKey = name.replace(/Framing$/, '');
		var imagePath = findValue(toJS(props.entry && props.entry.get('data')), imageKey);
		var f = parseFraming(props.value);
		var box = React.useRef(null);
		var dragging = React.useRef(false);
		var urlState = React.useState('');
		var url = urlState[0];
		var setUrl = urlState[1];

		React.useEffect(
			function () {
				var live = true;
				assetUrl(imagePath, props.getAsset).then(function (u) {
					if (live) setUrl(u);
				});
				return function () {
					live = false;
				};
			},
			[imagePath]
		);

		function setPoint(e) {
			var r = box.current.getBoundingClientRect();
			var x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
			var y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
			props.onChange(formatFraming({ zoom: f.zoom, x: x, y: y }));
		}

		var pos = f.x + '% ' + f.y + '%';
		return h(
			'div',
			{ className: 'smw-framing' },
			h(
				'div',
				{
					ref: box,
					id: props.forID,
					className: 'smw-framing-box',
					role: 'application',
					'aria-label': 'Photo framing: tap the part of the photo that must stay visible',
					onPointerDown: function (e) {
						if (!url) return;
						dragging.current = true;
						e.currentTarget.setPointerCapture(e.pointerId);
						setPoint(e);
					},
					onPointerMove: function (e) {
						if (dragging.current) setPoint(e);
					},
					onPointerUp: function () {
						dragging.current = false;
					},
					onPointerCancel: function () {
						dragging.current = false;
					}
				},
				url
					? [
							h('img', {
								key: 'img',
								src: url,
								alt: '',
								draggable: false,
								style: {
									objectPosition: pos,
									transform: 'scale(' + f.zoom / 100 + ')',
									transformOrigin: pos
								}
							}),
							h('span', { key: 'dot', className: 'smw-framing-dot', style: { left: f.x + '%', top: f.y + '%' } })
						]
					: h('p', { className: 'smw-framing-empty' }, 'Add a photo above first, then set its framing here.')
			),
			h(
				'div',
				{ className: 'smw-framing-row' },
				h(
					'label',
					null,
					'Zoom ',
					h('input', {
						type: 'range',
						min: 100,
						max: 300,
						step: 5,
						value: f.zoom,
						disabled: !url,
						onChange: function (e) {
							props.onChange(formatFraming({ zoom: Number(e.target.value), x: f.x, y: f.y }));
						}
					}),
					' ' + Math.round(f.zoom) + '%'
				),
				h(
					'button',
					{
						type: 'button',
						disabled: !url,
						onClick: function () {
							props.onChange('100 50 50');
						}
					},
					'Reset'
				)
			)
		);
	}

	function FramingPreview(props) {
		var f = parseFraming(props.value);
		return h('span', null, 'Zoom ' + f.zoom + '%, focus ' + f.x + '% / ' + f.y + '%');
	}

	CMS.registerWidget('framing', FramingControl, FramingPreview);

	/* ------------------------------------------------------------------------------------------
	 * Loading screen: hide once the CMS has drawn its UI (15 s fallback).
	 * ---------------------------------------------------------------------------------------- */

	var loading = document.getElementById('cms-loading');
	if (loading) {
		var hide = function () {
			if (!loading.isConnected) return;
			loading.classList.add('is-done');
			setTimeout(function () {
				loading.remove();
			}, 300);
			loadObserver.disconnect();
		};
		var loadObserver = new MutationObserver(function () {
			if (document.querySelectorAll('body button').length >= 3) hide();
		});
		loadObserver.observe(document.body, { childList: true, subtree: true });
		setTimeout(hide, 15000);
	}

	/* ------------------------------------------------------------------------------------------
	 * "Manage team" button next to the account menu (floats bottom-right as a fallback).
	 * ---------------------------------------------------------------------------------------- */

	var TEAM_ICON =
		'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';

	function teamButton() {
		var a = document.createElement('a');
		a.id = 'smw-team-button';
		a.href = '/admin/team';
		a.title = 'Manage team';
		a.innerHTML = TEAM_ICON + '<span>Manage team</span>';
		return a;
	}

	function placeTeamButton() {
		var account = document.querySelector('button[aria-label="Show Account Menu"]');
		var button = document.getElementById('smw-team-button');
		if (account && account.parentElement) {
			if (button && button.nextElementSibling === account && !button.classList.contains('is-floating')) return;
			button = button || teamButton();
			button.classList.remove('is-floating');
			account.parentElement.insertBefore(button, account);
		} else if (!button && document.querySelectorAll('body button').length >= 3) {
			button = teamButton();
			button.classList.add('is-floating');
			document.body.appendChild(button);
		}
	}

	new MutationObserver(placeTeamButton).observe(document.body, { childList: true, subtree: true });
})();
