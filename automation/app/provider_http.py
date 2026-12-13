
import requests

from urllib.parse import urljoin, urlsplit


def validate_provider_url(url, allowed_hosts):

    parsed = urlsplit(url)

    if (
        parsed.scheme != "https"
        or parsed.hostname not in allowed_hosts
        or parsed.username is not None
        or parsed.password is not None
        or parsed.port not in (None, 443)
    ):
        raise ValueError("Unapproved provider URL")

    return url


def fetch_provider_page(
    url,
    allowed_hosts,
    timeout=10,
    max_redirects=4,
    max_bytes=8000000
):

    visited = set()
    redirects = []

    with requests.Session() as session:

        for attempt in range(max_redirects + 1):

            validate_provider_url(
                url, allowed_hosts
            )

            if url in visited:
                raise RuntimeError("Redirect loop")

            visited.add(url)

            with session.get(
                url,
                timeout=timeout,
                allow_redirects=False,
                stream=True,
                headers={
                    "User-Agent": "IPOResearch/1.0",
                    "Accept": "text/html,application/xhtml+xml"
                }
            ) as response:

                if response.status_code in (
                    301, 302, 303, 307, 308
                ):

                    location = response.headers.get(
                        "Location"
                    )

                    if not location:
                        raise RuntimeError(
                            "Redirect without destination"
                        )

                    destination = urljoin(
                        url, location
                    )

                    validate_provider_url(
                        destination, allowed_hosts
                    )

                    redirects.append({
                        "from": url,
                        "to": destination,
                        "status": response.status_code
                    })

                    url = destination
                    continue

                response.raise_for_status()

                chunks = []
                size = 0

                for chunk in response.iter_content(
                    chunk_size=65536
                ):

                    size += len(chunk)

                    if size > max_bytes:
                        raise RuntimeError(
                            "Provider response too large"
                        )

                    chunks.append(chunk)

                content = b"".join(chunks)

                return {
                    "status": response.status_code,
                    "url": url,
                    "redirects": redirects,
                    "content": content
                }

    raise RuntimeError("Redirect limit exceeded")
