# Windows Calculator PCF

PCF Control implementing Windows Standard Calculator UI for Dynamics CRM.

## Build

```bash
npm install
npm run build
```

## Local Test

```bash
npm start watch
# Open http://localhost:8181
```

## Deploy

```bash
# Push directly to environment (dev)
pac pcf push --publisher-prefix new

# Or build solution and import
cd ../CRMSolution
pac solution init --publisher-name TechLabs --publisher-prefix new
pac solution add-reference --path ../WindowsCalculator
msbuild /t:build /restore
```
