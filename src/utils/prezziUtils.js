export const fetchPrezziMultipli = async (
  assetList,
  setPrezziAttuali,
  setPrezziLoading = () => {}
) => {
  if (!assetList || assetList.length === 0) return;

  // Setta loading true solo se la funzione è stata passata
  if (setPrezziLoading) {
    const loadingMap = Object.fromEntries(assetList.map(asset => [asset, true]));
    setPrezziLoading(loadingMap);
  }

  try {
    const res = await fetch('/api/asset/getRealValueMultipleAsset', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ assets: assetList }),
    });

    const data = await res.json();

    if (!res.ok || !data) {
      console.error('Errore nella fetch multipla dei prezzi:', data);
      setPrezziAttuali({});
      return;
    }

    setPrezziAttuali(data);
  } catch (err) {
    console.error('Errore durante il fetch dei prezzi:', err);
    setPrezziAttuali({});
  } finally {
    if (setPrezziLoading) {
      const loaded = Object.fromEntries(assetList.map(asset => [asset, false]));
      setPrezziLoading(loaded);
    }
  }
};
