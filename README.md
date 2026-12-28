# whattowatch

Discover films and TV by title, mood, genre, original language, country of origin or a scene you have in mind. The site uses plain HTML, CSS and JavaScript. It requires no installation, build, account, API key or backend.

## Open the site

Open index.html in a modern browser and keep all files in this folder together. The scripts and selected catalogue load directly from disk. Live data and poster images require internet access. Some browsers restrict requests or persistent storage for local files. A static HTTP server is preferable for testing hosted behavior.

For GitHub Pages, use the contents of this folder at the root of the Pages source, preserving assets/ and all relative paths. The intended public base is https://punitverma1196.github.io/whattowatch/ . No publication or external submission is part of this release.

## Search and save

- Search titles in the header. Press Enter to jump to results. Matching local titles appear during the live search if available. The live list replaces that preview. A prefix lookup can help when a title of at least three characters has no first-page match.
- For an idea, describe a setting or action in English and choose **Find matches**. Try “beach movie”, “I want a movie related to mountains” or “Can you recommend a story where they rob a train?” A submitted idea clears the title query and vice versa.
- Choose Films or TV shows, mood, genre, original language and country. All active filters must match. The words “movie” and “show” in an idea are treated as filler. Use the format buttons for a strict choice.
- Choose a card for details and source links. Use the bookmark to add or remove a title. Watchlist is local to this browser and origin, with no account or sync. Direct-file and hosted lists may differ. If storage is blocked, changes can last only for the current page session.
- Surprise me draws from the displayed titles. Reset filters clears both searches. The three spotlights are editorial choices.

## Sources and limitations

[Wikidata](https://www.wikidata.org/) supplies structured data under CC0. The browser queries its public Action API for direct film, TV series and miniseries classifications, original language (P364), country of origin (P495), genres (P136) and IMDb IDs (P345). It displays selected labels and dates. Search order and coverage change. Titles without usable labels, direct classifications or IMDb IDs may be absent. Alternate titles and partial words can be missed. Language and country menus are selected lists. Multiple origins can apply. Mood is a genre heuristic documented in Sources & limits. No streaming availability, age suitability or ratings are inferred.

The fallback in catalog.js contains 48 Wikidata selections with edited dates, classifications and tags. Previews show up to 12 matches. Errors, timeouts and rate limits show a labelled fallback and Retry. If a title search has no live matches, a matching local selection can still appear with a notice. A failed request for another page preserves earlier results. Allow time before retrying a rate limit.

### Idea search

English rules simplify requests to one phrase, recognize a few synonyms such as seaside and beach, and remove common filler words. Other queries use up to six remaining words in order. This is heuristic keyword processing, not semantic AI. Negation, complex requirements and other languages are unreliable. Use short concrete phrases and the separate filters.

The site examines up to 20 English Wikipedia search candidates per idea. It checks story sections for phrase mentions, ranks by mention count and verifies title metadata through Wikidata. Each result links to the exact article revision. A mention can be incidental or ambiguous and excerpts may contain spoilers. Missing filter metadata excludes a title when that filter is active. No match means none verified in the sample. On a service error the site offers Retry without substituting unrelated recommendations.

Shortened, markup-cleaned passages are credited to the linked [English Wikipedia](https://en.wikipedia.org/) contributors and shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Search terms, derived phrases, filters and record identifiers are sent to Wikimedia services as needed. Responses are cached in memory for the current page.

[MetaHub](https://images.metahub.space/) supplies external posters by IMDb ID and the Dune and Severance backdrops. The Interstellar backdrop is from [TMDB](https://www.themoviedb.org/movie/157336). Artwork belongs to its respective rights holders, separate from CC0 metadata. Review rights before public use. No endorsement is implied. Posters may be unavailable or incorrect. A text tile remains when an image fails.

## Search visibility

The initial HTML contains a descriptive title, description, canonical URL, social preview metadata, headings and a short guide. sitemap.xml lists the one public page. Searches and private watchlists are browser state with no separate public URLs. Update absolute URLs in index.html, sitemap.xml and robots.txt if the public base changes.

The supplied robots.txt references the project sitemap. [Google reads robots.txt at the host root](https://developers.google.com/crawling/docs/robots-txt/create-robots-txt), so a copy at /whattowatch/robots.txt cannot set rules for github.io or the account host. No host-level file was changed. These files cannot guarantee indexing, ranking or a particular position.

## Release checks

The local HTTP checks use the /whattowatch/ prefix. Verify that the scripts, styles, images, robots.txt and sitemap.xml resolve there. Check that the canonical and social URLs agree with the sitemap. At desktop and narrow widths, test title search, idea evidence, combined filters, empty results, saving and removing a title, and error recovery. Live results will vary.
