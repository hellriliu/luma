from itertools import product
c=product(sorted('qwertyuiopasdfghjklzxcvbnm'), repeat=26)
for x, i in enumerate(c, 26**8):
    s=''.join(i)
    if s=='infinity':
        print(x)
        break
