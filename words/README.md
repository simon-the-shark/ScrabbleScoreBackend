# Word lists

Words that can be put on a 15×15 board, one per line, gzipped. `npm run words` regenerates them from the sources below: it keeps lowercase words of 2-15 tiles, drops accents which do not have their own tiles (and, in German, turns ß into SS) and leaves out proper names, abbreviations and phrases. `npm run dict` turns them into the dictionaries used by the API and the app.

None of them is an official tournament list.

| Language | Source | License |
|---|---|---|
| English | [ENABLE](https://github.com/dolph/dictionary) by Alan Beale and M. Cooper | public domain |
| German | [german-wordlist](https://github.com/enz/german-wordlist) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Dutch | [Nederlandse woordenlijst](https://github.com/OpenTaal/opentaal-wordlist) by [OpenTaal](https://www.opentaal.org) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Norwegian Bokmål | [Norsk ordbank – bokmål 2005](https://www.nb.no/sprakbanken/ressurskatalog/oai-nb-no-sbr-5/) by Språkbanken, Nasjonalbiblioteket | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Swedish | [SALDO:s morfologi](https://spraakbanken.gu.se/en/resources/saldom) by Språkbanken Text, University of Gothenburg | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Catalan | [DISC](https://github.com/jmontane/disc) by Joan Montané | [GPL 3.0](https://www.gnu.org/licenses/gpl-3.0.html) |

The Polish dictionary, a snapshot of [sjp.pl](https://sjp.pl/sl/growy/) (GPL 2 or [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) from July 2020, is too big to be kept here. It is downloaded from `dbs/` on the `master` branch, where Git LFS holds it.
