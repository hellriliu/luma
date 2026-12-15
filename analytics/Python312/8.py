from itertools import*
c=product(sorted('мария'), repeat=4)
for x, i in enumerate(c, 1):
    s=''.join(i)
    if x==211:
        print(s)
