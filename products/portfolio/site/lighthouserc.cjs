module.exports = {
  ci: {
    collect: {
      url: [
        "/",
        "/articles/reading-the-room-before-drawing-the-sign/",
        "/contact/",
      ].map(
        (path) =>
          `${process.env.SEAM_SITE_URL || "http://127.0.0.1:4321"}${path}`,
      ),
      numberOfRuns: 1,
      settings: {
        chromeFlags:
          "--headless --no-sandbox --disable-dev-shm-usage --disable-brave-update",
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.95 }],
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "categories:seo": ["error", { minScore: 0.95 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2500 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
        "total-blocking-time": ["error", { maxNumericValue: 200 }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci" },
  },
};
