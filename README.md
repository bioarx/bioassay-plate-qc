# Bioassay Plate QC

A zero-dependency browser app for quick bioassay plate quality-control summaries.

Drop a local CSV and calculate:

- positive and negative control mean, sample SD, and CV
- Z-prime (Z′)
- signal-to-background ratio and control separation
- control-normalized response for every well
- configurable exploratory hit calls
- plate map and analyzed CSV export

All input data stays in the browser. The app has no backend, analytics, or network dependency.

## Live demo

[Open Bioassay Plate QC](https://bioarx.github.io/bioassay-plate-qc/)

## Quick start

```bash
python3 -m http.server 8080
```

Open `http://127.0.0.1:8080` and choose `examples/sample-plate.csv`, or double-click `index.html` in a browser that allows local JavaScript modules.

## Input

CSV with three required columns:

```csv
well,role,value
A01,positive,103
B01,negative,10
C01,sample,72
```

Accepted roles are `positive`, `negative`, and `sample`. At least two positive and two negative controls are required.

The positive control should represent the intended full-effect direction. Normalization maps the negative-control mean to 0% and the positive-control mean to 100%, including assays where the raw signal decreases with effect.

## Validation

```bash
npm test
```

The tests cover descriptive statistics, Z′, control normalization, CSV parsing, hit calls, export, and fail-closed control requirements.

## Scientific basis

Z′ is calculated as:

```text
Z′ = 1 - 3(σpositive + σnegative) / |μpositive - μnegative|
```

See [docs/scientific-method.md](docs/scientific-method.md) for sources, conventions, and limitations.

## Scope

This software is a calculation and exploratory QC aid. It does not:

- perform or validate the underlying assay
- choose a protocol-specific acceptance criterion
- replace review of plate layout, drift, edge effects, or biological controls
- produce a regulatory decision

## Privacy

Files are parsed locally in the browser and are not uploaded. Users remain responsible for their device, browser extensions, and how exported files are stored.

## License

Released under the [MIT License](LICENSE).
