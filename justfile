# Embed the canonical philosophy synthesis into each skill that cites it, so a
# single-skill install (which only ships that skill's own folder) includes it.
# Idempotent: run after editing simpler/PHILOSOPHY_SYNTHESIS.md.
sync:
    @for skill in api-ok unplop grok; do cp simpler/PHILOSOPHY_SYNTHESIS.md "$skill/PHILOSOPHY_SYNTHESIS.md"; done
