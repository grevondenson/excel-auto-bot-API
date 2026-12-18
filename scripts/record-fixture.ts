const connectorId = process.argv[2];

if (!connectorId) {
  process.stderr.write("Usage: npm run record-fixture -- <connector-id>\n");
  process.exit(1);
}

process.stderr.write(
  `Connector "${connectorId}" is not registered yet. Connectors will be added starting in Task 3.\n`
);
process.exit(1);
