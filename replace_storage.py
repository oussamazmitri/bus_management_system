import os

directory = r"c:/Users/MSI/Desktop/projetpfe-srtb_internal_sys/srt_bizerte_internal_system/frontend/src"

count = 0
for root, _, files in os.walk(directory):
    for file in files:
        if file.endswith((".js", ".jsx")):
            filepath = os.path.join(root, file)
            try:
                with open(filepath, "r", encoding="utf-8") as f:
                    content = f.read()
                if "localStorage" in content:
                    content = content.replace("localStorage", "sessionStorage")
                    with open(filepath, "w", encoding="utf-8") as f:
                        f.write(content)
                    print(f"Updated {filepath}")
                    count += 1
            except Exception as e:
                print(f"Error processing {filepath}: {e}")

print(f"Total files updated: {count}")
