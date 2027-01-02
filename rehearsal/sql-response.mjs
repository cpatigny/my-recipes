export async function sqlResponse(request, connection) {
  const { query, params } = await request.json();
  try {
    const { fields, rows, affectedRows } = await connection.query(query, params, { rowMode: 'array' });
    return Response.json({
      command: 'SELECT',
      fields,
      rowCount: affectedRows || rows.length,
      rows: rows.map(row => row.map(value => {
        if (value == null) return null;
        return typeof value === 'object' ? JSON.stringify(value) : String(value);
      })),
    });
  } catch (error) {
    return Response.json({ message: error.message, code: error.code }, { status: 400 });
  }
}
