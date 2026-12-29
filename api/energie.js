// api/energie.js
// Lecture Supabase - données fictives uniquement.

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({
      error: "Methode non autorisee"
    });
  }

  const url = process.env.GTB_SUPABASE_URL;
  const key = process.env.GTB_SUPABASE_KEY;
  const email = process.env.GTB_READER_EMAIL;
  const password = process.env.GTB_READER_PASSWORD;

  if (!url || !key || !email || !password) {
    return res.status(500).json({
      error: "Configuration GTB incomplete"
    });
  }

  try {
    const auth = await fetch(
      `${url}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          apikey: key,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password }),
        signal: AbortSignal.timeout(10000)
      }
    );

    if (!auth.ok) {
      return res.status(502).json({
        error: "Authentification GTB impossible"
      });
    }

    const { access_token } = await auth.json();

    if (!access_token) {
      return res.status(502).json({
        error: "Authentification GTB invalide"
      });
    }

    const params = new URLSearchParams({
      select: "*",
      locataire: "eq.ZONE_TEST",
      order: "jour.desc",
      limit: "200"
    });

    const response = await fetch(
      `${url}/rest/v1/bilan_energie?${params}`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${access_token}`
        },
        signal: AbortSignal.timeout(10000)
      }
    );

    if (!response.ok) {
      return res.status(502).json({
        error: "Lecture GTB impossible"
      });
    }

    const data = await response.json();

    return res.status(200).json({
      success: true,
      mode: "DEMO",
      nombre_lignes: data.length,
      bilan_journalier: data
    });

  } catch {
    return res.status(500).json({
      error: "Erreur de connexion GTB"
    });
  }
}
