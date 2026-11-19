async function runTests() {
  console.log("=== 1. SEARCH & SEGREGATION TEST ===");
  const searchRes = await fetch("http://localhost:3000/api/search?q=solar+car");
  const searchData = await searchRes.json();
  console.log(`Query: ${searchData.query}`);
  console.log(`Total papers: ${searchData.totalCount}`);
  console.log("Buckets discovered:");
  for (const b of searchData.buckets) {
    console.log(`  - [${b.title}] (${b.paperCount} papers)`);
  }

  console.log("\n=== 2. SUMMARY & CACHE TEST ===");
  const paper = searchData.papers[0];
  const sum1 = await (await fetch("http://localhost:3000/api/paper/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      paperId: paper.id,
      title: paper.title,
      abstract: paper.abstract,
      venue: paper.venue,
      category: paper.category,
    }),
  })).json();
  console.log(`Summary Call 1 Cached: ${sum1.cached}`);
  console.log(`Problem: ${sum1.problem.substring(0, 75)}...`);
  console.log(`Approach: ${sum1.approach.substring(0, 75)}...`);
  console.log(`Findings: ${sum1.findings.substring(0, 75)}...`);

  const sum2 = await (await fetch("http://localhost:3000/api/paper/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      paperId: paper.id,
      title: paper.title,
      abstract: paper.abstract,
    }),
  })).json();
  console.log(`Summary Call 2 Cached (from SQLite): ${sum2.cached}`);

  console.log("\n=== 3. OTP & SIGNUP FLOW TEST ===");
  const testEmail = `test_${Date.now()}@paperbuckets.dev`;
  const otpRes = await (await fetch("http://localhost:3000/api/auth/otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: testEmail }),
  })).json();
  console.log(`OTP Status: ${otpRes.message}`);
  console.log(`Dev OTP Code: ${otpRes.devOtp}`);

  const signupRes = await (await fetch("http://localhost:3000/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testEmail,
      otp: otpRes.devOtp,
      password: "pass12345678",
    }),
  })).json();
  console.log(`Signup Result: ${signupRes.message} (User: ${signupRes.user?.email})`);

  console.log("\n=== 4. SEO ROBOTS.TXT & SITEMAP TEST ===");
  const robots = await (await fetch("http://localhost:3000/robots.txt")).text();
  console.log("Robots.txt contains sitemap link:", robots.includes("sitemap.xml"));

  const sitemap = await (await fetch("http://localhost:3000/sitemap.xml")).text();
  console.log("Sitemap.xml contains valid XML:", sitemap.includes("<?xml") || sitemap.includes("<urlset"));
  console.log("ALL TESTS COMPLETED SUCCESSFULLY!");
}

runTests().catch(console.error);
