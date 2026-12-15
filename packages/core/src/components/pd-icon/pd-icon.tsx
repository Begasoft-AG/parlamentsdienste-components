import { Component, ComponentInterface, Element, h, Host, Prop, State, Watch } from '@stencil/core';
import { getSvgContent, getURL, iconContent } from '../../utils';

@Component({
    tag: 'pd-icon',
    styleUrl: 'pd-icon.scss',
    shadow: true,
    assetsDirs: ['assets/icons'],
})
export class Icon implements ComponentInterface {
    private io?: IntersectionObserver;
    private hostLabel?: string;

    @Element() element!: HTMLElement;

    @State() private svgContent?: string;
    private isVisible = false;

    /**
     * Specifies the `src` url of an SVG file to use.
     */
    @Prop() src?: string;

    /**
     * Name of an icon from the provided gallery
     */
    @Prop() name?: string;

    /**
     * Size of the icon in 'rem'
     */
    @Prop() size?: number;

    /**
     * Icon will be loaded lazily when it is visible
     */
    @Prop() lazy = true;

    /**
     * Rotation in 'deg'
     */
    @Prop() rotate: number = 0;

    /**
     * Flip in X/Y direction
     */
    @Prop() flip: 'x' | 'y' | 'xy';

    /**
     * Spin animation in ms per rotation
     */
    @Prop() spin: number;

    /** change animation direction */
    @Prop() spinReverse: boolean = false;

    /** Accessible name. Without this or an initial aria-label, the icon is decorative and hidden from screen readers. */
    @Prop() iconTitle: string;

    /** Additional description via aria-description, which has limited screen reader support. */
    @Prop() iconDescription: string;

    public connectedCallback() {
        this.waitUntilVisible();
    }

    public componentWillLoad() {
        this.hostLabel = this.element.getAttribute('aria-label') || undefined;
    }

    public componentDidLoad() {
        // Frameworks can set props before customElements.whenDefined activates the watchers.
        if (this.isVisible) this.loadIcon();
        else if (!this.lazy) this.lazyChanged();
    }

    public disconnectedCallback() {
        this.stopObserving();
    }

    @Watch('lazy')
    protected lazyChanged() {
        this.stopObserving();
        this.waitUntilVisible();
    }

    private stopObserving() {
        this.io?.disconnect();
        this.io = undefined;
    }

    private waitUntilVisible() {
        if (this.isVisible || this.io) return;

        if (!this.lazy || typeof window === 'undefined' || !window.IntersectionObserver) {
            this.isVisible = true;
            this.loadIcon();
        } else if (this.element.isConnected) {
            const io = (this.io = new window.IntersectionObserver(
                entries => {
                    if (io === this.io && entries.some(entry => entry.isIntersecting)) {
                        this.stopObserving();
                        this.isVisible = true;
                        this.loadIcon();
                    }
                },
                { rootMargin: '50px' },
            ));

            io.observe(this.element);
        }
    }

    private getIconUrl() {
        return this.src || (this.name ? getURL(`./assets/icons/icon_${this.name}.svg`) : undefined);
    }

    @Watch('src')
    @Watch('name')
    loadIcon() {
        if (!this.isVisible) return;

        const url = this.getIconUrl();
        if (!url) {
            this.svgContent = undefined;
        } else if (iconContent.has(url)) {
            this.svgContent = iconContent.get(url);
        } else {
            getSvgContent(url).then(() => {
                if (this.getIconUrl() === url) this.svgContent = iconContent.get(url);
            });
        }
    }

    public render() {
        const flipX = this.flip?.includes('x') ? 'scaleX(-1)' : undefined;
        const flipY = this.flip?.includes('y') ? 'scaleY(-1)' : undefined;
        const rotate = this.rotate ? `rotate(${this.rotate}deg)` : undefined;

        const transformStyle = [flipX, flipY, rotate].filter(x => x !== undefined).join(' ');
        const label = this.iconTitle || this.hostLabel;

        return (
            <Host
                role={label ? 'img' : undefined}
                aria-label={label}
                aria-description={label && this.iconDescription ? this.iconDescription : undefined}
                aria-hidden={label ? undefined : 'true'}
                class={{
                    spin: !!this.spin,
                }}
                style={{
                    fontSize: this.size ? `${this.size}rem` : null,
                    transform: transformStyle ?? null,
                    animationDuration: this.spin ? `${this.spin}ms` : null,
                    animationName: this.spinReverse ? `spin-reverse` : null,
                }}>
                <div class="pd-icon-inner" aria-hidden="true" innerHTML={this.svgContent}></div>
            </Host>
        );
    }
}
