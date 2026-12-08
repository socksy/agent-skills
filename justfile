# Embed the canonical philosophy synthesis into each skill that cites it, so a
# single-skill install (which only ships that skill's own folder) includes it.
# Idempotent: run after editing simpler/PHILOSOPHY_SYNTHESIS.md.
sync:
    @for skill in api-ok unplop grok simpler-review; do cp simpler/PHILOSOPHY_SYNTHESIS.md "$skill/PHILOSOPHY_SYNTHESIS.md"; done

# Install every skill in this repo globally. Override the agent: `just install '*'`.
install agent="claude-code": sync
    npx -y skills add . --skill '*' --agent '{{agent}}' --global --yes
