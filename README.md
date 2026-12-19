# 🚀 Розпізнавання рукописних цифр (MNIST + TensorFlow.js)

[![Demo](https://img.shields.io/badge/Demo-GitHub%20Pages-green)](https://DobrunStanislav.github.io/mnist-digit-recognizer/web/)

## 📖 Опис
Повний цикл розробки згорткової нейронної мережі (3 шари `Conv2D`) для розпізнавання рукописних цифр MNIST: дослідження даних (EDA), навчання з аугментацією, конвертація з квантизацією `float16` у TensorFlow.js та розгортання у браузері.

## ✨ Функціональність
- ✅ Малювання цифри мишкою або пальцем із центруванням у формат `28×28`
- ✅ Режим автопрогнозу в реальному часі (realtime)
- ✅ Завантаження власного зображення цифри
- ✅ Гістограма ймовірностей для всіх 10 класів (`0–9`)
- ✅ Використання WebGL backend та `tf.tidy()` для оптимізації пам'яті

## 🛠️ Технології
- Python 3.10+, TensorFlow / Keras 2.15+
- TensorFlow.js 4.20
- HTML5 / CSS3 / Vanilla JavaScript
- GitHub Pages

## 🚀 Швидкий старт
```bash
git clone https://github.com/DobrunStanislav/mnist-digit-recognizer
pip install -r requirements.txt
# Запустіть послідовно notebooks/01, 02, 03, потім:
python -m http.server 8000 --directory web
```

## 📊 Результати
| Метрика | Значення |
| :--- | :--- |
| Архітектура | CNN (3 шари Conv2D) + Dropout |
| Датасет | MNIST (60 000 train / 10 000 test) |
| Test Accuracy | *вставте результат після запуску notebook 02* |

## 👤 Автор
**Добрун Станіслав Сергійович** (група Ім-26, КДПУ) — [GitHub](https://github.com/DobrunStanislav)

## 📄 Ліцензія
MIT License
