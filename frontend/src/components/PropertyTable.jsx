export default function PropertyTable({ properties }) {
  return (
    <section className="panel">
      <h2>Listings</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>District</th>
              <th>Price</th>
              <th>Surface</th>
              <th>Price/m²</th>
              <th>Rooms</th>
            </tr>
          </thead>
          <tbody>
            {properties.map((item) => (
              <tr key={item.id || item.externalId}>
                <td>{item.title}</td>
                <td>{item.district}</td>
                <td>€{Number(item.priceEur).toLocaleString("en-IE")}</td>
                <td>{item.surfaceM2} m²</td>
                <td>€{Number(item.pricePerM2).toLocaleString("en-IE")}</td>
                <td>{item.rooms ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
