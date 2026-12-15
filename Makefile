.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara821 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara821 demo

grafico:
	./bin/ara821 grafico > assets/grafico.svg

serve:
	./bin/ara821 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara821 grafico > /tmp/ara821-grafico-check.svg
	diff assets/grafico.svg /tmp/ara821-grafico-check.svg
	./bin/ara821 demo > /dev/null

clean:
	rm -rf node_modules dist
