"""Package the static app and full project after running scripts/validate.js."""
from hashlib import sha256
from json import loads
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"


def digest(path):
    sig = sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            sig.update(chunk)
    return sig.hexdigest()


def tree(path):
    return sorted(p for p in path.rglob("*") if p.is_file() and not p.is_symlink()
                  and "__pycache__" not in p.parts)


def release(label, base, paths):
    filename = ROOT / ("Orbitarium-" + label + ".zip")
    entries = {p.relative_to(base).as_posix(): p for p in paths}
    assert "index.html" in entries and "ASSET-LICENSES.md" in entries
    assert not any(s.startswith(("brief/", "output/", "node_modules/", "refs/")) for s in entries)
    with ZipFile(filename, "w", allowZip64=True) as packet:
        for name, path in sorted(entries.items()):
            kind = ZIP_STORED if path.suffix in (".jpg", ".png", ".webm", ".woff2") else ZIP_DEFLATED
            packet.write(path, name, compress_type=kind, compresslevel=5)
    with ZipFile(filename) as packet:
        assert sorted(packet.namelist()) == sorted(entries)
        for name, path in entries.items():
            with packet.open(name) as stream:
                sig = sha256()
                for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                    sig.update(chunk)
            assert sig.hexdigest() == digest(path), name
    print(filename.name, len(entries), "verified files,", filename.stat().st_size, "bytes")
    return digest(filename) + "  " + filename.name


def main():
    manifest = loads((ROOT / "verification/manifest.json").read_text(encoding="utf-8"))
    for relative, record in manifest["manifest"].items():
        assert digest(ROOT / relative) == record["sha256"], relative
    base_files = [ROOT / f for f in (
        ".gitignore", "index.html", "README.md", "ASSET-LICENSES.md",
        "package.json", "package-lock.json",
    )]
    for directory in ("src", "assets", "tests", "scripts", "dist", "verification"):
        base_files.extend(tree(ROOT / directory))
    signatures = [
        release("Web", DIST, tree(DIST)),
        release("Complete", ROOT, base_files),
    ]
    (ROOT / "SHA256SUMS.txt").write_text("\n".join(signatures) + "\n", encoding="ascii")
    print(*signatures, sep="\n")


if __name__ == "__main__":
    main()
