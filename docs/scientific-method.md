# Scientific Method

## Metrics

### Mean and sample standard deviation

Control variability uses sample standard deviation with denominator `n - 1`. Each control group requires at least two wells.

### Coefficient of variation

```text
CV (%) = sample SD / |mean| × 100
```

CV is reported as unavailable when the mean is zero.

### Z-prime

```text
Z′ = 1 - 3(σpositive + σnegative) / |μpositive - μnegative|
```

The application reports the value and does not automatically label the assay pass/fail. Suitability depends on the assay, controls, intended use, replicate design, and protocol.

### Control normalization

```text
normalized effect (%) = (value - μnegative) / (μpositive - μnegative) × 100
```

The positive control is mapped to 100% and the negative control to 0%. Values outside 0-100% are preserved rather than clipped.

### Exploratory hit call

A sample is marked as a hit when its normalized effect is greater than or equal to the user-entered threshold. Control wells are never called hits. The threshold is not an assay acceptance criterion.

## Primary references

- Zhang JH, Chung TDY, Oldenburg KR. A Simple Statistical Parameter for Use in Evaluation and Validation of High Throughput Screening Assays. *Journal of Biomolecular Screening*. 1999;4(2):67-73. https://doi.org/10.1177/108705719900400206
- NIH/NCATS Assay Guidance Manual, HTS Assay Validation. https://www.ncbi.nlm.nih.gov/books/NBK83783/

## Deliberate omissions in v0.1

- no automatic Z′ acceptance label
- no spatial drift or edge-effect model
- no robust z-score or B-score hit calling
- no replicate compound aggregation
- no multi-plate comparison

Those features require explicit method selection and validation rather than silent defaults.

