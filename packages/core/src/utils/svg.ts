export const iconContent = new Map<string, string>();
const requests = new Map<string, Promise<any>>();

// Only accept a single <svg> root, e.g. to reject HTML fallback pages served with status 200.
const validateSvgContent = (svgContent: string) => {
    const body = new DOMParser().parseFromString(svgContent, 'text/html').body;
    const svg = body.firstElementChild;
    return body.childElementCount === 1 && svg.nodeName.toLowerCase() === 'svg' ? svg.outerHTML : '';
};

export const getSvgContent = (url: string) => {
    // see if we already have a request for this url
    let req = requests.get(url);

    if (!req) {
        if (typeof fetch !== 'undefined') {
            // we don't already have a request
            req = fetch(url)
                .then((rsp) => {
                    if (rsp.ok) {
                        return rsp.text().then((svgContent) => {
                            iconContent.set(url, validateSvgContent(svgContent));
                        });
                    }
                    iconContent.set(url, '');
                })
                .catch((error) => {
                    requests.delete(url);
                    console.error(`Failed to load SVG: ${url}`, error);
                });

            // cache for the same requests
            requests.set(url, req);
        } else {
            // set to empty for ssr scenarios and resolve promise
            iconContent.set(url, '');
            return Promise.resolve();
        }
    }

    return req;
};
